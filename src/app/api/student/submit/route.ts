import { after } from "next/server";
import { z } from "zod";
import { featureByCode } from "@/lib/content";
import { cleanPayload, describeDecisions, roundDef, validateSubmission } from "@/lib/rounds";
import { db, must, ping, UserError } from "@/lib/server/db";
import { nudgeQueue } from "@/lib/server/eval/worker";
import { teamRoute } from "@/lib/server/http";
import { loadStudentState } from "@/lib/server/views";

export const maxDuration = 60;

const text = z.string().max(2000);
const list = z.array(z.string().max(10)).max(10).optional();
const body = z.object({
  round: z.number().int().min(1).max(5),
  payload: z.object({
    answers: z.record(text),
    problems: list,
    primaryProblem: z.string().max(10).optional(),
    affectedYears: list,
    customProblems: z.array(z.object({ code: z.string().max(10), title: z.string().max(120) })).max(5).optional(),
    persona: z.string().max(10).optional(),
    firstProblem: z.number().int().optional(),
    features: list,
    topThree: list,
    firstFeature: z.string().max(10).optional(),
    justifications: z.record(text).optional(),
    customFeatures: z
      .array(z.object({ code: z.string().max(10), name: z.string().max(60), cost: z.number().int(), detail: z.string().max(160) }))
      .max(5)
      .optional(),
    option: z.string().max(300).optional(),
    productName: z.string().max(100).optional(),
  }),
});

export const POST = teamRoute(async (req, teamId) => {
  const { round, payload } = body.parse(await req.json());
  const state = await loadStudentState(teamId);
  if (!state) throw new UserError("This team is no longer registered.", 401);
  if (state.submittedRounds.includes(round)) throw new UserError("Your team has already submitted this round.", 409);
  if (state.round?.number !== round || !state.canSubmit) throw new UserError("This round is not accepting submissions.", 409);

  // "Our own response" is always allowed alongside the offered options.
  const options = state.event ? [...state.event.options, "Our own response"] : [];
  const errors = validateSubmission(round, payload, options, state.team.topic);
  if (Object.keys(errors).length) throw new UserError("Some answers need more detail.", 422, errors);

  const p = cleanPayload(round, payload);
  const answers = roundDef(round).questions.map((q) => ({ key: q.key, question: q.label, answer: p.answers[q.key] }));
  for (const [i, d] of describeDecisions(round, p).entries()) {
    answers.push({ key: `decision_${i + 1}`, question: d.label, answer: d.value });
  }
  const features = (p.features ?? [])
    .filter((code) => featureByCode.has(code))
    .map((code) => ({
      code,
      rank: (p.topThree?.indexOf(code) ?? -1) + 1 || "",
      first: p.firstFeature === code,
      justification: p.justifications?.[code] ?? null,
    }));

  must(
    await db().rpc("submit_round", {
      p_team: teamId,
      p_round: round,
      p_payload: p,
      p_answers: answers,
      p_features: features,
      p_event: round === 4 ? state.event : null,
    }),
  );
  after(async () => {
    await ping();
    await nudgeQueue();
  });
  return { message: "Your response has been submitted successfully." };
});
