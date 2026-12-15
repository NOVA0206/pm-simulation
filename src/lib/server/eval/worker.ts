import "server-only";
import { DEFAULT_TOPIC, isTopicId } from "@/lib/content";
import { db, must, ping } from "../db";
import { callGroq, groqModel, RateLimited } from "./groq";
import { buildMessages, suspiciousText, type EvaluationInput } from "./prompt";
import { PROMPT_VERSION } from "./rubrics";
import { parseEvaluation } from "./schema";

interface Job {
  job_id: string;
  submission_id: string;
  lock_token: string;
  attempts: number;
}

const setting = (name: string, fallback: number) => Math.max(1, Number(process.env[name]) || fallback);

async function loadInput(submissionId: string): Promise<EvaluationInput> {
  const sub = must(
    await db()
      .from("team_submissions")
      .select("team_id, round_number, payload, event_snapshot, teams(topic)")
      .eq("id", submissionId)
      .single(),
  );
  const previous = must(
    await db()
      .from("team_submissions")
      .select("round_number, payload")
      .eq("team_id", sub.team_id)
      .lt("round_number", sub.round_number)
      .order("round_number"),
  );
  const rawTeam = Array.isArray(sub.teams) ? sub.teams[0] : sub.teams;
  const topic = isTopicId(rawTeam?.topic) ? rawTeam.topic : DEFAULT_TOPIC;
  return {
    topic,
    round: sub.round_number,
    payload: sub.payload,
    event: sub.event_snapshot,
    previous: previous.map((p) => ({ round: p.round_number, payload: p.payload })),
  };
}

async function evaluate(job: Job) {
  try {
    const input = await loadInput(job.submission_id);
    const result = parseEvaluation(input.round, await callGroq(input.round, buildMessages(input)));
    const flagged = suspiciousText(input.payload);
    must(
      await db().rpc("complete_evaluation", {
        p_job: job.job_id,
        p_token: job.lock_token,
        p_eval: {
          ...result,
          model: groqModel(),
          prompt_version: PROMPT_VERSION,
          needs_manual_review: result.needs_manual_review || flagged,
          review_note: flagged ? "The answers contain text that looks aimed at the AI evaluator. Please read them yourself." : null,
        },
      }),
    );
  } catch (err) {
    // The submission is untouched and no score is written: it stays pending or failed until it succeeds.
    must(
      await db().rpc("fail_evaluation", {
        p_job: job.job_id,
        p_token: job.lock_token,
        p_error: err instanceof Error ? err.message : String(err),
        p_cooldown: err instanceof RateLimited ? err.retryAfterSeconds : 0,
      }),
    );
  }
}

/**
 * Processes queued evaluations until the queue is empty, the rate limit is reached or the
 * time budget runs out. Safe to call from many places at once: the database hands each job
 * to one worker and enforces the shared requests-per-minute limit.
 */
export async function runEvaluations(budgetMs = 20_000): Promise<number> {
  if (!process.env.GROQ_API_KEY) return 0;
  const started = Date.now();
  let processed = 0;
  while (Date.now() - started < budgetMs) {
    const jobs = must(
      await db().rpc("claim_evaluation_jobs", {
        p_limit: setting("EVAL_CONCURRENCY", 4),
        p_rpm: setting("EVAL_REQUESTS_PER_MINUTE", 20),
        p_lease_seconds: 90,
      }),
    ) as Job[];
    if (!jobs.length) break;
    await Promise.all(jobs.map(evaluate));
    processed += jobs.length;
  }
  if (processed) await ping();
  return processed;
}

let lastKick = 0;
/** Fire-and-forget nudge from ordinary traffic, so the queue drains even if the instructor is offline. */
export async function nudgeQueue() {
  if (Date.now() - lastKick < 8000) return;
  lastKick = Date.now();
  try {
    await runEvaluations();
  } catch (err) {
    console.error("Evaluation worker:", err);
  }
}
