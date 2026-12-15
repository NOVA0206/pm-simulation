import "server-only";
import { ADAPTIVE_EVENT_CODE, DEFAULT_TOPIC, isTopicId, pickTopicEvent, type TopicId } from "@/lib/content";
import { roundDef } from "@/lib/rounds";
import { activeSession, db, must } from "./db";
import { compareTeams, computeTopicWinners } from "./ranking";
import type { AdminDashboard, AdminTeamRow, Criterion, EventView, JobStatus, RoundClock, StudentResults, StudentState } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const clock = (r: any): RoundClock => ({
  number: r.number,
  status: r.status === "active" && r.ends_at && Date.parse(r.ends_at) <= Date.now() ? "closed" : r.status,
  endsAt: r.ends_at,
  remainingSeconds: r.remaining_seconds,
  durationSeconds: r.duration_seconds,
});

export const eventView = (e: any): EventView => ({
  title: e.title,
  scenario: e.scenario,
  options: e.response_options,
  topic: isTopicId(e.topic) ? e.topic : null,
});

// One to-one joins come back as an object from PostgREST, to-many as an array.
const one = (v: any) => (Array.isArray(v) ? v[0] : v) ?? null;
const safeTopic = (v: unknown): TopicId => (isTopicId(v) ? v : DEFAULT_TOPIC);

export async function loadStudentState(teamId: string): Promise<StudentState | null> {
  const team = must(
    await db()
      .from("teams")
      .select(
        "id, name, topic, access_code, is_active, started_at, session_id, presentation_score, team_members(position, name), team_submissions(round_number, payload, override_score, evaluation_jobs(status), ai_evaluations(is_current, total_score, maximum_score, criteria, strengths, improvements, reasoning_summary)), team_scores(r1,r2,r3,r4,r5,total), workshop_sessions(is_active, status, current_round, winners_revealed_at)",
      )
      .eq("id", teamId)
      .limit(1),
  )[0] as any;
  const session = team && one(team.workshop_sessions);
  if (!team?.is_active || !session?.is_active) return null;

  const teamTopic = safeTopic(team.topic);

  const row = session.current_round
    ? (must(
        await db()
          .from("rounds")
          .select("*, surprise_events(code, topic, title, scenario, response_options)")
          .eq("session_id", team.session_id)
          .eq("number", session.current_round)
          .single(),
      ) as any)
    : null;

  // Late access can target an earlier round than the current one.
  const late = must(
    await db()
      .from("rounds")
      .select("*, surprise_events(code, topic, title, scenario, response_options)")
      .eq("session_id", team.session_id)
      .contains("late_team_ids", [teamId])
      .order("number")
      .limit(1),
  )[0] as any;

  const shown = late ?? row;
  const submitted: number[] = team.team_submissions.map((s: any) => s.round_number);
  const history = Object.fromEntries(team.team_submissions.map((s: any) => [s.round_number, s.payload]));
  const round = shown ? clock(shown) : null;
  if (round && late) round.status = "active";
  if (round && late) round.endsAt = null;

  const open = Boolean(late) || (session.status === "running" && shown?.status === "active" && Date.parse(shown.ends_at) + 15_000 > Date.now());

  let event: EventView | null = null;
  const linkedEvent = shown?.surprise_events ? one(shown.surprise_events) : null;
  if (shown?.number === 4 && linkedEvent && shown.status !== "pending") {
    if (linkedEvent.code === ADAPTIVE_EVENT_CODE) {
      const allEvents = must(
        await db().from("surprise_events").select("code, topic, title, scenario, response_options").order("sort_order").order("created_at"),
      ) as any[];
      const picked = pickTopicEvent(allEvents, teamTopic);
      event = picked ? eventView(picked) : null;
    } else {
      event = eventView(linkedEvent);
    }
  }

  // Live aggregate workshop counts only (never exposes other teams' names or scores).
  const activeTeams = must(
    await db()
      .from("teams")
      .select("id, started_at, team_members(id)")
      .eq("session_id", team.session_id)
      .eq("is_active", true),
  ) as any[];

  const activeTeamIds = activeTeams.map((t) => t.id as string);
  const registeredStudents = activeTeams.reduce((sum, t) => sum + (t.team_members?.length ?? 0), 0);
  const teamsStarted = activeTeams.filter((t) => Boolean(t.started_at)).length;

  let roundSubmissions = 0;
  if (activeTeamIds.length > 0) {
    const subQuery = db()
      .from("team_submissions")
      .select("id", { count: "exact", head: true })
      .in("team_id", activeTeamIds);
    const subRes = session.current_round > 0
      ? await subQuery.eq("round_number", session.current_round)
      : await subQuery;
    roundSubmissions = subRes.count ?? 0;
  }

  // Post-game evaluation report: visible once the competition finishes or all 5 rounds are submitted.
  // Rankings stay strictly null until the instructor reveals the Champions.
  const winnersRevealed = Boolean(session.winners_revealed_at);
  const showResults = session.status === "finished" || submitted.length >= 5 || winnersRevealed;
  let results: StudentResults | null = null;

  if (showResults) {
    const scoreRow = one(team.team_scores) ?? {};
    const evalRounds = [1, 2, 3, 4, 5].map((n) => {
      const sub = team.team_submissions.find((s: any) => s.round_number === n);
      const max = roundDef(n).maxPoints;
      if (!sub) {
        return {
          round: n,
          score: null,
          maximum: max,
          status: "missing" as const,
          overridden: false,
          reasoningSummary: null,
          strengths: [],
          improvements: [],
          criteria: [],
        };
      }
      const jobStatus = (one(sub.evaluation_jobs)?.status as JobStatus) ?? "pending";
      const currentEval = (sub.ai_evaluations ?? []).find((e: any) => e.is_current) ?? null;
      return {
        round: n,
        score: scoreRow[`r${n}`] ?? null,
        maximum: max,
        status: jobStatus,
        overridden: sub.override_score != null,
        reasoningSummary: currentEval?.reasoning_summary ?? null,
        strengths: (currentEval?.strengths as string[]) ?? [],
        improvements: (currentEval?.improvements as string[]) ?? [],
        criteria: (currentEval?.criteria as Criterion[]) ?? [],
      };
    });

    let ranking: StudentResults["ranking"] = null;
    if (winnersRevealed) {
      const allTeamRows = must(
        await db()
          .from("teams")
          .select("id, name, topic, final_submitted_at, team_members(position, name), team_scores(r1,r2,r3,r4,r5,total)")
          .eq("session_id", team.session_id)
          .eq("is_active", true),
      ) as any[];
      const rankable = allTeamRows.map((t) => {
        const sc = one(t.team_scores) ?? {};
        return {
          id: t.id as string,
          name: t.name as string,
          topic: safeTopic(t.topic),
          members: [...(t.team_members ?? [])].sort((a: any, b: any) => a.position - b.position).map((m: any) => m.name as string),
          total: sc.total ?? 0,
          r1: sc.r1 ?? null,
          r2: sc.r2 ?? null,
          r4: sc.r4 ?? null,
          r5: sc.r5 ?? null,
          finalSubmittedAt: t.final_submitted_at ?? null,
        };
      });
      rankable.sort(compareTeams);
      const myIdx = rankable.findIndex((t) => t.id === teamId);
      ranking = {
        rank: myIdx >= 0 ? myIdx + 1 : rankable.length,
        totalTeams: rankable.length,
        champions: rankable.slice(0, 3).map((t, i) => ({ rank: i + 1, name: t.name, topic: t.topic, total: t.total })),
        topicWinners: computeTopicWinners(rankable),
      };
    }

    results = {
      total: scoreRow.total ?? 0,
      presentation: team.presentation_score ?? 0,
      rounds: evalRounds,
      ranking,
    };
  }

  return {
    serverNow: new Date().toISOString(),
    competition: { status: session.status, currentRound: session.current_round, winnersRevealed },
    team: {
      name: team.name,
      topic: teamTopic,
      accessCode: team.access_code,
      members: [...team.team_members].sort((a: any, b: any) => a.position - b.position).map((m: any) => m.name),
      started: Boolean(team.started_at),
    },
    stats: {
      registeredStudents,
      activeTeams: activeTeams.length,
      teamsStarted,
      roundSubmissions,
      currentRound: session.current_round,
    },
    round,
    canSubmit: Boolean(team.started_at && shown && open && !submitted.includes(shown.number) && (shown.number !== 4 || event)),
    event,
    submittedRounds: submitted.sort(),
    history,
    results,
  };
}

export async function loadDashboard(): Promise<AdminDashboard> {
  const session = await activeSession();
  const [roundRows, events, teamRows, cooling, errorRows] = await Promise.all([
    db().from("rounds").select("*").eq("session_id", session.id).order("number").then(must),
    db().from("surprise_events").select("*").order("sort_order").order("created_at").then(must),
    db()
      .from("teams")
      .select(
        "id, name, topic, access_code, created_at, started_at, shortlisted, presentation_score, final_submitted_at, team_members(position, name), team_scores(r1,r2,r3,r4,r5,total), team_submissions(round_number, override_score, evaluation_jobs(status))",
      )
      .eq("session_id", session.id)
      .eq("is_active", true)
      .then(must),
    db().from("evaluation_attempts").select("cooldown_until").gt("cooldown_until", new Date().toISOString()).order("cooldown_until", { ascending: false }).limit(1).then(must),
    db().from("evaluation_jobs").select("last_error, status").not("last_error", "is", null).order("updated_at", { ascending: false }).limit(1).then(must),
  ]);

  const queue: Record<JobStatus, number> = { pending: 0, processing: 0, evaluated: 0, failed: 0, needs_review: 0 };

  const teams = (teamRows as any[]).map((t) => {
    const score = one(t.team_scores) ?? {};
    const rounds = [1, 2, 3, 4, 5].map((n) => {
      const sub = t.team_submissions.find((s: any) => s.round_number === n);
      const job = sub ? (one(sub.evaluation_jobs)?.status as JobStatus) ?? null : null;
      if (job) queue[job]++;
      return { submitted: Boolean(sub), job, score: score[`r${n}`] ?? null, overridden: sub?.override_score != null };
    });
    return {
      id: t.id,
      name: t.name,
      topic: safeTopic(t.topic),
      accessCode: t.access_code,
      members: [...t.team_members].sort((a: any, b: any) => a.position - b.position).map((m: any) => m.name),
      registeredAt: t.created_at,
      started: Boolean(t.started_at),
      shortlisted: t.shortlisted,
      presentation: t.presentation_score,
      rounds,
      total: score.total ?? 0,
      rank: 0,
      r1: score.r1 ?? null,
      r2: score.r2 ?? null,
      r4: score.r4 ?? null,
      r5: score.r5 ?? null,
      finalSubmittedAt: t.final_submitted_at,
    };
  });
  teams.sort(compareTeams);
  const ranked: AdminTeamRow[] = teams.map(({ r1: _1, r2: _2, r4: _4, r5: _5, finalSubmittedAt: _f, ...t }, i) => ({ ...t, rank: i + 1 }));
  const topicWinners = computeTopicWinners(ranked);

  return {
    serverNow: new Date().toISOString(),
    session: {
      status: session.status,
      registrationOpen: session.registration_open,
      allowSolo: session.allow_solo_teams,
      currentRound: session.current_round,
      winnersRevealed: Boolean(session.winners_revealed_at),
    },
    rounds: (roundRows as any[]).map((r) => ({ ...clock(r), eventId: r.event_id })),
    events: (events as any[]).filter((e) => e.code !== ADAPTIVE_EVENT_CODE).map((e) => ({ id: e.id, code: e.code, ...eventView(e) })),
    teams: ranked,
    topicWinners,
    queue,
    coolingDownUntil: (cooling as any[])[0]?.cooldown_until ?? null,
    lastError: (errorRows as any[])[0]?.last_error ?? null,
    aiConfigured: Boolean(process.env.GROQ_API_KEY),
  };
}
