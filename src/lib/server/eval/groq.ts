import "server-only";
import { jsonSchema } from "./schema";

export const DEFAULT_MODEL = "openai/gpt-oss-120b";
export const groqModel = () => process.env.GROQ_MODEL || DEFAULT_MODEL;

export class RateLimited extends Error {
  constructor(public retryAfterSeconds: number) {
    super(`Groq rate limit reached; retrying in ${retryAfterSeconds}s`);
  }
}

export async function callGroq(round: number, messages: { role: string; content: string }[]): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not set");
  const model = groqModel();
  const isGptOss = model.startsWith("openai/gpt-oss");

  const res = await fetch(`${process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1"}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({
      model,
      messages,
      temperature: 0,
      seed: 7,
      max_completion_tokens: 3000,
      // Strict schemas are only documented for gpt-oss; other models get JSON mode plus the zod check.
      response_format: isGptOss
        ? { type: "json_schema", json_schema: { name: "evaluation", strict: true, schema: jsonSchema(round) } }
        : { type: "json_object" },
      ...(isGptOss && { reasoning_effort: process.env.GROQ_REASONING_EFFORT || "low" }),
    }),
  });

  if (res.status === 429) {
    const header = Number(res.headers.get("retry-after"));
    throw new RateLimited(Math.min(3600, Math.max(5, Math.ceil(header || 30))));
  }
  if (!res.ok) throw new Error(`Groq ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = body.choices?.[0]?.message?.content;
  if (!content) throw new Error("Groq returned an empty response");
  return content;
}
