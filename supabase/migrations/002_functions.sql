-- Atomic operations. Only the server (service_role) may call these.
-- Business errors are raised as 'CM:<message>' so the API can show them safely.

create function public.create_workshop_session() returns uuid language plpgsql as $$
declare v_id uuid;
begin
  update workshop_sessions set is_active = false where is_active;
  insert into workshop_sessions default values returning id into v_id;
  insert into rounds (session_id, number) select v_id, n from generate_series(1,5) n;
  return v_id;
end $$;

create function public.register_team(
  p_name text, p_name_key text, p_code text, p_members text[], p_token_hash text, p_topic text default 'food'
) returns uuid language plpgsql as $$
declare s workshop_sessions; v_team uuid; v_count int := coalesce(array_length(p_members,1),0);
begin
  -- Row lock serialises registrations so the team cap cannot be overshot.
  select * into s from workshop_sessions where is_active for update;
  if not found or not s.registration_open then raise exception 'CM:Registration is closed.'; end if;
  if p_topic not in ('food','fintech','education','travel','healthcare','marketplace','entertainment') then
    raise exception 'CM:Please choose a valid product industry.';
  end if;
  if v_count > 3 or v_count < (case when s.allow_solo_teams then 1 else 2 end) then
    raise exception 'CM:A team needs % to 3 members.', case when s.allow_solo_teams then 1 else 2 end;
  end if;
  if (select count(*) from teams where session_id = s.id and is_active) >= s.max_teams then
    raise exception 'CM:The competition is full.';
  end if;
  if exists (select 1 from teams where session_id = s.id and is_active and name_key = p_name_key) then
    raise exception 'CM:That team name is already taken.';
  end if;
  insert into teams (session_id, name, name_key, topic, access_code)
    values (s.id, p_name, p_name_key, p_topic, p_code) returning id into v_team;
  insert into team_members (team_id, position, name)
    select v_team, ord, m from unnest(p_members) with ordinality as t(m, ord);
  insert into team_access_sessions (team_id, token_hash) values (v_team, p_token_hash);
  insert into team_scores (team_id) values (v_team);
  insert into game_events (session_id, team_id, type, detail, actor)
    values (s.id, v_team, 'team_registered', jsonb_build_object('topic', p_topic), 'team');
  return v_team;
end $$;

create function public.submit_round(
  p_team uuid, p_round int, p_payload jsonb, p_answers jsonb, p_features jsonb, p_event jsonb
) returns uuid language plpgsql as $$
declare t teams; s workshop_sessions; r rounds; v_sub uuid; v_late boolean;
begin
  select * into t from teams where id = p_team and is_active for update;
  if not found then raise exception 'CM:Team not found.'; end if;
  select * into s from workshop_sessions where id = t.session_id and is_active;
  if not found then raise exception 'CM:This workshop has ended.'; end if;
  if t.started_at is null then raise exception 'CM:Press Start Competition first.'; end if;
  select * into r from rounds where session_id = s.id and number = p_round for share;
  if exists (select 1 from team_submissions where team_id = p_team and round_number = p_round) then
    raise exception 'CM:Your team has already submitted this round.';
  end if;
  v_late := p_team = any(r.late_team_ids);
  -- 15s grace covers slow networks when the clock hits zero.
  if not v_late and not (
    s.status = 'running' and r.status = 'active' and now() <= r.ends_at + interval '15 seconds'
  ) then
    raise exception 'CM:This round is not accepting submissions.';
  end if;
  insert into team_submissions (team_id, round_id, round_number, payload, event_snapshot)
    values (p_team, r.id, p_round, p_payload, p_event) returning id into v_sub;
  insert into submission_answers (submission_id, position, question_key, question_text, answer_text)
    select v_sub, ord, a->>'key', a->>'question', a->>'answer'
    from jsonb_array_elements(p_answers) with ordinality as x(a, ord);
  insert into selected_features (submission_id, feature_id, coin_cost, priority_rank, is_first_release, justification)
    select v_sub, c.id, c.coin_cost, nullif(f->>'rank','')::int, coalesce((f->>'first')::boolean,false), f->>'justification'
    from jsonb_array_elements(p_features) f join feature_catalogue c on c.code = f->>'code';
  insert into evaluation_jobs (submission_id) values (v_sub);
  if p_round = 5 then update teams set final_submitted_at = now() where id = p_team; end if;
  update rounds set late_team_ids = array_remove(late_team_ids, p_team) where id = r.id and v_late;
  insert into game_events (session_id, team_id, type, detail, actor)
    values (s.id, p_team, 'round_submitted', jsonb_build_object('round', p_round, 'late', v_late), 'team');
  return v_sub;
end $$;

create function public.recalc_team_score(p_team uuid) returns void language plpgsql as $$
declare v int[] := array[null,null,null,null,null]::int[]; rec record; v_pres int; v_total int;
begin
  -- Lock first so parallel evaluations for one team cannot overwrite each other with stale values.
  perform 1 from team_scores where team_id = p_team for update;
  for rec in
    select s.round_number, coalesce(s.override_score, e.total_score) as score
    from team_submissions s
    left join ai_evaluations e on e.submission_id = s.id and e.is_current
    where s.team_id = p_team
  loop
    v[rec.round_number] := rec.score;
  end loop;
  select presentation_score into v_pres from teams where id = p_team;
  -- Presentation points top up Round 5 and never take it past its 25-point maximum.
  if v[5] is not null or v_pres > 0 then v[5] := least(25, coalesce(v[5],0) + v_pres); end if;
  v_total := coalesce(v[1],0)+coalesce(v[2],0)+coalesce(v[3],0)+coalesce(v[4],0)+coalesce(v[5],0);
  update team_scores set r1=v[1], r2=v[2], r3=v[3], r4=v[4], r5=v[5], total=v_total, updated_at=now()
    where team_id = p_team;
end $$;

-- Hands out at most as many jobs as the shared rate limit allows.
create function public.claim_evaluation_jobs(p_limit int, p_rpm int, p_lease_seconds int)
returns table (job_id uuid, submission_id uuid, lock_token uuid, attempts int)
language plpgsql as $$
#variable_conflict use_column
declare v_room int;
begin
  perform pg_advisory_xact_lock(hashtext('campusmate_eval_queue'));
  if exists (select 1 from evaluation_attempts where cooldown_until > now()) then return; end if;
  select least(p_limit, p_rpm - count(*))::int into v_room
    from evaluation_attempts where started_at > now() - interval '60 seconds';
  if v_room <= 0 then return; end if;

  -- A worker that died on its last attempt must not leave the job stuck.
  update evaluation_jobs set status='failed', lock_token=null, last_error='Evaluator timed out repeatedly.', updated_at=now()
    where status='processing' and locked_until < now() and evaluation_jobs.attempts >= max_attempts;

  return query
  with picked as (
    select j.id from evaluation_jobs j
    where (j.status='pending' and j.run_after <= now()) or (j.status='processing' and j.locked_until < now())
    order by j.run_after, j.created_at
    limit v_room for update skip locked
  ), updated as (
    update evaluation_jobs j set status='processing', attempts=j.attempts+1, lock_token=gen_random_uuid(),
      locked_until=now() + make_interval(secs => p_lease_seconds), updated_at=now()
    from picked where j.id = picked.id
    returning j.id, j.submission_id, j.lock_token, j.attempts
  ), logged as (
    insert into evaluation_attempts (job_id, lock_token) select u.id, u.lock_token from updated u
  )
  select u.id, u.submission_id, u.lock_token, u.attempts from updated u;
end $$;

-- Idempotent: a stale or repeated call (wrong lock token) writes nothing.
create function public.complete_evaluation(p_job uuid, p_token uuid, p_eval jsonb)
returns boolean language plpgsql as $$
declare j evaluation_jobs; v_team uuid; v_review boolean := (p_eval->>'needs_manual_review')::boolean;
begin
  select * into j from evaluation_jobs where id = p_job for update;
  if not found or j.status <> 'processing' or j.lock_token <> p_token then return false; end if;
  update ai_evaluations set is_current = false where submission_id = j.submission_id and is_current;
  insert into ai_evaluations (submission_id, model, prompt_version, total_score, maximum_score, criteria,
      strengths, improvements, reasoning_summary, needs_manual_review, review_note, retry_count)
    values (j.submission_id, p_eval->>'model', p_eval->>'prompt_version', (p_eval->>'total_score')::int,
      (p_eval->>'maximum_score')::int, p_eval->'criteria', p_eval->'strengths', p_eval->'improvements',
      p_eval->>'reasoning_summary', v_review, p_eval->>'review_note', j.attempts - 1);
  update evaluation_jobs set status = case when v_review then 'needs_review' else 'evaluated' end,
      lock_token=null, locked_until=null, last_error=null, updated_at=now() where id = p_job;
  update evaluation_attempts set outcome='ok' where lock_token = p_token;
  select team_id into v_team from team_submissions where id = j.submission_id;
  perform recalc_team_score(v_team);
  return true;
end $$;

-- p_cooldown > 0 means Groq rate limited us: pause the whole queue and do not count the attempt.
create function public.fail_evaluation(p_job uuid, p_token uuid, p_error text, p_cooldown int)
returns void language plpgsql as $$
declare j evaluation_jobs;
begin
  select * into j from evaluation_jobs where id = p_job for update;
  if not found or j.status <> 'processing' or j.lock_token <> p_token then return; end if;
  update evaluation_attempts set outcome = case when p_cooldown > 0 then 'rate_limited' else 'error' end,
    error = left(p_error, 500),
    cooldown_until = case when p_cooldown > 0 then now() + make_interval(secs => p_cooldown) end
    where lock_token = p_token;
  update evaluation_jobs set
    attempts = case when p_cooldown > 0 then attempts - 1 else attempts end,
    status = case when p_cooldown = 0 and attempts >= max_attempts then 'failed' else 'pending' end,
    run_after = now() + make_interval(secs => case when p_cooldown > 0 then p_cooldown else 5 * attempts * attempts end),
    lock_token=null, locked_until=null, last_error=left(p_error, 500), updated_at=now()
    where id = p_job;
end $$;

create function public.requeue_evaluations(p_session uuid, p_submission uuid default null)
returns int language plpgsql as $$
declare v int;
begin
  update evaluation_jobs j set status='pending', attempts=0, run_after=now(), lock_token=null,
      locked_until=null, last_error=null, updated_at=now()
    from team_submissions s join teams t on t.id = s.team_id
    where j.submission_id = s.id and t.session_id = p_session
      and (case when p_submission is null then j.status = 'failed' else s.id = p_submission end);
  get diagnostics v = row_count;
  return v;
end $$;

create function public.set_score_override(p_submission uuid, p_score int, p_reason text, p_actor text, p_max int)
returns void language plpgsql as $$
declare s team_submissions; v_old int;
begin
  select * into s from team_submissions where id = p_submission for update;
  if not found then raise exception 'CM:Submission not found.'; end if;
  if p_score is not null and (p_score < 0 or p_score > p_max) then
    raise exception 'CM:Score must be between 0 and %.', p_max;
  end if;
  select coalesce(s.override_score, (select total_score from ai_evaluations where submission_id = s.id and is_current)) into v_old;
  update team_submissions set override_score = p_score,
    override_reason = case when p_score is null then null else p_reason end where id = s.id;
  insert into score_audit_logs (team_id, round_number, action, old_value, new_value, reason, actor)
    values (s.team_id, s.round_number, case when p_score is null then 'override_removed' else 'override' end,
      v_old, p_score, p_reason, p_actor);
  perform recalc_team_score(s.team_id);
end $$;

create function public.set_presentation_score(p_team uuid, p_score int, p_reason text, p_actor text)
returns void language plpgsql as $$
declare v_old int;
begin
  select presentation_score into v_old from teams where id = p_team for update;
  if not found then raise exception 'CM:Team not found.'; end if;
  update teams set presentation_score = p_score where id = p_team;
  insert into score_audit_logs (team_id, round_number, action, old_value, new_value, reason, actor)
    values (p_team, 5, 'presentation', v_old, p_score, p_reason, p_actor);
  perform recalc_team_score(p_team);
end $$;

-- Competition and round clock. The database clock is the only clock that matters.
create function public.control_competition(p_action text, p_round int default null, p_seconds int default null)
returns void language plpgsql as $$
declare s workshop_sessions; r rounds;
begin
  select * into s from workshop_sessions where is_active for update;
  if p_action = 'start_competition' then
    if s.status <> 'setup' then raise exception 'CM:The competition has already started.'; end if;
    update workshop_sessions set status='running' where id=s.id;
  elsif p_action = 'pause' then
    if s.status <> 'running' then raise exception 'CM:The competition is not running.'; end if;
    update workshop_sessions set status='paused' where id=s.id;
    update rounds set status='paused', remaining_seconds=greatest(0, ceil(extract(epoch from ends_at - now()))::int), ends_at=null
      where session_id=s.id and status='active';
  elsif p_action = 'resume' then
    if s.status <> 'paused' then raise exception 'CM:The competition is not paused.'; end if;
    update workshop_sessions set status='running' where id=s.id;
    update rounds set status='active', ends_at=now() + make_interval(secs => remaining_seconds), remaining_seconds=null
      where session_id=s.id and status='paused';
  elsif p_action = 'start_round' then
    if s.status <> 'running' then raise exception 'CM:Start or resume the competition first.'; end if;
    select * into r from rounds where session_id=s.id and number=p_round;
    if not found then raise exception 'CM:Unknown round.'; end if;
    if r.status <> 'pending' then raise exception 'CM:Round % has already been started. Use +time to reopen it.', p_round; end if;
    update rounds set status='closed', ends_at=least(ends_at, now()) where session_id=s.id and status in ('active','paused');
    update rounds set status='active', started_at=now(), ends_at=now() + make_interval(secs => duration_seconds) where id=r.id;
    update workshop_sessions set current_round=p_round where id=s.id;
  elsif p_action = 'end_round' then
    update rounds set status='closed', ends_at=least(coalesce(ends_at, now()), now()), remaining_seconds=null
      where session_id=s.id and number=s.current_round and status in ('active','paused');
  elsif p_action = 'add_time' then
    if s.status <> 'running' then raise exception 'CM:Resume the competition first.'; end if;
    update rounds set status='active', ends_at=greatest(coalesce(ends_at, now()), now()) + make_interval(secs => p_seconds)
      where session_id=s.id and number=s.current_round and status in ('active','closed');
  elsif p_action = 'finish' then
    update rounds set status='closed', remaining_seconds=null where session_id=s.id and status in ('active','paused');
    update workshop_sessions set status='finished', registration_open=false where id=s.id;
  else
    raise exception 'CM:Unknown action.';
  end if;
end $$;
