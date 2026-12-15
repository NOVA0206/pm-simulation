-- Upgrade migration for existing CampusMate databases -> Product Wars 2026 (7 Industries).
-- Safe to run once on an existing Supabase project that already ran 001–003.

alter table public.workshop_sessions
  alter column title set default 'Product Wars 2026 — 7 Industries. 1 Championship.';

alter table public.teams
  add column if not exists topic text not null default 'food';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'teams_topic_check'
  ) then
    alter table public.teams
      add constraint teams_topic_check
      check (topic in ('food','fintech','education','travel','healthcare','marketplace','entertainment'));
  end if;
end $$;

alter table public.surprise_events
  add column if not exists topic text;

alter table public.feature_catalogue
  add column if not exists topic text;

drop function if exists public.register_team(text, text, text, text[], text);

create or replace function public.register_team(
  p_name text, p_name_key text, p_code text, p_members text[], p_token_hash text, p_topic text default 'food'
) returns uuid language plpgsql as $$
declare s workshop_sessions; v_team uuid; v_count int := coalesce(array_length(p_members,1),0);
begin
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

revoke execute on function public.register_team(text, text, text, text[], text, text) from public, anon, authenticated;
grant execute on function public.register_team(text, text, text, text[], text, text) to service_role;

insert into public.feature_catalogue (code, topic, name, coin_cost, sort_order) values
  ('FD01', 'food', 'Live order tracking', 20, 1),
  ('FD02', 'food', 'Transparent checkout', 15, 2),
  ('FD03', 'food', 'Restaurant discovery', 15, 3),
  ('FD04', 'food', 'Group ordering', 10, 4),
  ('FD05', 'food', 'Instant refund & support', 10, 5),
  ('FD06', 'food', 'Scheduled delivery slots', 15, 6),
  ('FD07', 'food', 'Clear-perk subscription', 20, 7),
  ('FD08', 'food', 'Smart grocery swap', 15, 8),
  ('FN01', 'fintech', 'Smart expense tracker', 20, 11),
  ('FN02', 'fintech', 'Savings goals & streaks', 15, 12),
  ('FN03', 'fintech', 'Bill splitting', 15, 13),
  ('FN04', 'fintech', 'Safe-to-spend daily pulse', 10, 14),
  ('FN05', 'fintech', 'Budget alerts', 10, 15),
  ('FN06', 'fintech', 'Subscription detector', 15, 16),
  ('FN07', 'fintech', 'Auto-save rules', 20, 17),
  ('FN08', 'fintech', 'Privacy-first control panel', 15, 18),
  ('ED01', 'education', 'AI tutor', 20, 21),
  ('ED02', 'education', 'Mentor matching', 15, 22),
  ('ED03', 'education', 'Learning tracker', 15, 23),
  ('ED04', 'education', 'Career roadmaps', 10, 24),
  ('ED05', 'education', 'Peer study pods', 10, 25),
  ('ED06', 'education', 'Skill assessments', 15, 26),
  ('ED07', 'education', 'Hands-on mini-projects', 20, 27),
  ('ED08', 'education', 'Verified portfolio builder', 15, 28),
  ('TR01', 'travel', 'Group itinerary & voting', 20, 31),
  ('TR02', 'travel', 'Fare comparison', 15, 32),
  ('TR03', 'travel', 'Local discovery', 15, 33),
  ('TR04', 'travel', 'Split trip expenses', 10, 34),
  ('TR05', 'travel', 'Offline maps & ticket vault', 10, 35),
  ('TR06', 'travel', 'Live transit alerts', 15, 36),
  ('TR07', 'travel', 'Verified ride-share & safety', 20, 37),
  ('TR08', 'travel', 'Weekend deal finder', 15, 38),
  ('HC01', 'healthcare', 'Appointment booking', 20, 41),
  ('HC02', 'healthcare', 'Flexible habit tracker', 15, 42),
  ('HC03', 'healthcare', 'Smart reminders', 15, 43),
  ('HC04', 'healthcare', 'Guided micro-workouts', 10, 44),
  ('HC05', 'healthcare', 'Encrypted report vault', 10, 45),
  ('HC06', 'healthcare', 'Family care circle', 15, 46),
  ('HC07', 'healthcare', 'Teleconsult quick-chat', 20, 47),
  ('HC08', 'healthcare', 'Calm symptom & sleep log', 15, 48),
  ('MK01', 'marketplace', 'Buyer protection & escrow', 20, 51),
  ('MK02', 'marketplace', 'Seller verification', 15, 52),
  ('MK03', 'marketplace', 'Smart product listings', 15, 53),
  ('MK04', 'marketplace', 'Instant price estimator', 10, 54),
  ('MK05', 'marketplace', 'Safe local pickup zones', 10, 55),
  ('MK06', 'marketplace', 'Anti-spam offer filter', 15, 56),
  ('MK07', 'marketplace', 'Quality inspection badge', 20, 57),
  ('MK08', 'marketplace', 'Fast dispute resolution', 15, 58),
  ('EN01', 'entertainment', 'Smart event discovery', 20, 61),
  ('EN02', 'entertainment', 'Group planning & polls', 15, 62),
  ('EN03', 'entertainment', 'Ticket booking & split pay', 15, 63),
  ('EN04', 'entertainment', 'Verified vibe & host ratings', 10, 64),
  ('EN05', 'entertainment', 'Smart calendar & reminders', 10, 65),
  ('EN06', 'entertainment', 'Post-event communities', 15, 66),
  ('EN07', 'entertainment', 'Safe ''Go-Together'' squads', 20, 67),
  ('EN08', 'entertainment', 'Indie host boost & check-in', 15, 68)
on conflict (code) do update set
  topic = excluded.topic,
  name = excluded.name,
  coin_cost = excluded.coin_cost,
  sort_order = excluded.sort_order;

insert into public.surprise_events (code, topic, title, scenario, response_options, sort_order) values
('EV_FOOD', 'food', 'A major restaurant partner withdraws',
 'One week before your big city relaunch, the top local restaurant group — representing 35% of your dinner orders — pulls out of SwiftBite over commission rates and demands exclusive perks.',
 '["Onboard and spotlight independent local kitchens instead","Negotiate a lower short-term commission to keep them","Pivot the launch focus to neighborhood groceries and snacks","Delay the relaunch until you sign two replacement chains"]', 1),
('EV_FINTECH', 'fintech', 'Users do not trust the app with financial information',
 'A viral social post warns young earners not to link bank accounts or grant SMS access to new finance apps. Overnight, 60% of PocketPulse signups abandon onboarding at the permissions screen.',
 '["Launch a manual and offline-first mode requiring zero bank access","Publish a plain-English security audit and step-by-step data controls","Partner with a trusted bank or UPI brand to co-sign your security","Pause new signups to redesign onboarding around privacy first"]', 2),
('EV_EDUCATION', 'education', 'A major content provider removes access to its learning material',
 'Ten days before exam and placement season, your biggest partner pulls 40% of SkillForge''s core video courses due to a licensing dispute, leaving enrolled learners with broken modules.',
 '["Replace missing videos with curated free resources and hands-on mini-projects","Focus SkillForge on peer study pods, mentors, and skill projects instead of courses","Negotiate a temporary 60-day license extension at higher cost","Pause affected tracks and refund or credit impacted learners transparently"]', 3),
('EV_TRAVEL', 'travel', 'A transport partner suddenly increases prices',
 'Right before a major long weekend, your primary intercity bus and shuttle partner hikes fares by 35%, making your flagship budget trips unaffordable for student groups.',
 '["Switch recommendations to train + local ride-share combinations","Absorb part of the price hike as a limited-time group discount","Shift weekend discovery to closer, lower-cost local getaways","Keep the higher fares transparent and offer group cost-splitting tools"]', 4),
('EV_HEALTHCARE', 'healthcare', 'Users are concerned about sharing personal health information',
 'News of a health-app data leak at a rival startup goes viral. CareLoop users flood support asking who sees their symptoms, prescriptions, and habit logs, and uninstalls jump 45%.',
 '["Make all wellness features work anonymously with on-device storage only","Strip out medical history fields from onboarding and ask only when needed","Publish a strict no-ad, no-data-selling pledge with one-tap data deletion","Delay clinic integrations and focus purely on private daily habits for now"]', 5),
('EV_MARKETPLACE', 'marketplace', 'Buyers report fake listings while sellers complain about verification',
 'A wave of scam listings hits TrustSwap over the weekend. When you tighten ID checks, genuine casual sellers complain that verification takes too long and threaten to move back to classifieds.',
 '["Require strict verification only for high-value items and new accounts","Hold payments in escrow for unverified sellers instead of blocking listings","Temporarily freeze new listings for 48 hours to clean out scam accounts","Add fast 10-second live video proof for items while keeping signup light"]', 6),
('EV_ENTERTAINMENT', 'entertainment', 'A flagship event gets cancelled after users have booked tickets',
 'Five hours before a sold-out Saturday indie concert, the venue cancels due to permit issues. 600 VibePass users — including 80 first-time Go-Together squads — are angry and demanding answers.',
 '["Issue instant automatic refunds plus credit for a backup event tonight","Quickly partner with nearby clubs to host a replacement community meetup","Hold funds for 48 hours while trying to reschedule the original artist","Give users a clear choice between instant refund or VIP transfer to next week"]', 7)
on conflict (code) do update set
  topic = excluded.topic,
  title = excluded.title,
  scenario = excluded.scenario,
  response_options = excluded.response_options,
  sort_order = excluded.sort_order;
