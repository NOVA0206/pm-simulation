import "server-only";
import { z } from "zod";
import { roundDef } from "@/lib/rounds";
import { RUBRICS } from "./rubrics";

const shape = z.object({
  total_score: z.number(),
  maximum_score: z.number(),
  criteria: z.array(
    z.object({
      name: z.string(),
      score: z.number().int().min(0).max(5),
      maximum: z.literal(5),
      reason: z.string().min(1).max(1500),
    }),
  ),
  strengths: z.array(z.string().max(800)).max(8),
  improvements: z.array(z.string().max(800)).max(8),
  reasoning_summary: z.string().min(1).max(3000),
  needs_manual_review: z.boolean(),
});

/** Throws on anything off-schema. Totals are recalculated here; the model's own sum is ignored. */
export function parseEvaluation(round: number, text: string) {
  const parsed = shape.parse(JSON.parse(text));
  const expected = RUBRICS[round].criteria.map((c) => c.name);
  const criteria = expected.map((name) => {
    const matches = parsed.criteria.filter((c) => c.name === name);
    if (matches.length !== 1) throw new Error(`Criterion "${name}" missing or repeated`);
    return matches[0];
  });
  if (parsed.criteria.length !== expected.length) throw new Error("Unexpected extra criteria");

  const total = criteria.reduce((sum, c) => sum + c.score, 0);
  const maximum = roundDef(round).maxPoints;
  return {
    ...parsed,
    criteria,
    total_score: total,
    maximum_score: maximum,
    // A model that cannot add up its own marks is worth a human look.
    needs_manual_review: parsed.needs_manual_review || parsed.total_score !== total,
  };
}

/** JSON Schema for Groq structured output (strict mode supports no numeric ranges; zod enforces those). */
export function jsonSchema(round: number) {
  const str = { type: "string" };
  const int = { type: "integer" };
  const object = (properties: Record<string, unknown>) => ({
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  });
  return object({
    total_score: int,
    maximum_score: int,
    criteria: {
      type: "array",
      items: object({ name: { type: "string", enum: RUBRICS[round].criteria.map((c) => c.name) }, score: int, maximum: int, reason: str }),
    },
    strengths: { type: "array", items: str },
    improvements: { type: "array", items: str },
    reasoning_summary: str,
    needs_manual_review: { type: "boolean" },
  });
}
