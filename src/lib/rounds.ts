// Round definitions and submission validation, shared by the forms, the API and the evaluator.
import { featureByCode, MAX_COINS, personaByCode, problemByCode } from "./content";

export interface Question {
  key: string;
  label: string;
  hint?: string;
  /** Short list items need less text than full explanations. */
  short?: boolean;
}

export interface RoundDef {
  number: 1 | 2 | 3 | 4 | 5;
  title: string;
  brief: string;
  maxPoints: number;
  questions: Question[];
}

export const ROUNDS: RoundDef[] = [
  {
    number: 1,
    title: "Find the Problem",
    brief: "Study the problems, reviews and feedback. Pick your top three problems, choose the #1 problem, and briefly explain why.",
    maxPoints: 20,
    questions: [
      {
        key: "why",
        label: "Why does your primary problem matter most?",
        hint: "How to answer: State who is affected, how often it hurts them, and mention 1–2 clues from the student reviews or feedback (2–3 sentences).",
      },
      {
        key: "rejected",
        label: "Why did you skip the other problems?",
        hint: "How to answer: Name 1–2 problems you left out and explain why they are less urgent or affect fewer students (1–2 sentences).",
      },
    ],
  },
  {
    number: 2,
    title: "Understand Your Users",
    brief: "Choose your target student, list three problems they face, mark the #1 need, and briefly explain your focus.",
    maxPoints: 15,
    questions: [
      {
        key: "problem1",
        label: "User problem 1",
        hint: "Write one specific daily struggle this student faces on campus (short phrase).",
        short: true,
      },
      {
        key: "problem2",
        label: "User problem 2",
        hint: "Write a second distinct struggle this student deals with (short phrase).",
        short: true,
      },
      {
        key: "problem3",
        label: "User problem 3",
        hint: "Write a third struggle this student experiences (short phrase).",
        short: true,
      },
      {
        key: "first",
        label: "Why solve your #1 need first for this student?",
        hint: "How to answer: Explain what improves in their daily college life right away if you fix this need first (2 sentences).",
      },
      {
        key: "others",
        label: "Why focus on this student instead of the other two?",
        hint: "How to answer: Compare them with the other two year groups and explain why this group needs CampusMate most urgently right now (1–2 sentences).",
      },
    ],
  },
  {
    number: 3,
    title: "Build Your Solution",
    brief: `Spend up to ${MAX_COINS} coins on features tailored to your choices, rank your top three, and pick your first release.`,
    maxPoints: 20,
    questions: [
      {
        key: "why",
        label: "Why this feature set and first release?",
        hint: "How to answer: Connect your chosen features to your target student's #1 problem and explain why your first release must ship before the rest (2–3 sentences).",
      },
      {
        key: "notBuilding",
        label: "What did you leave out to stay within 100 coins, and why?",
        hint: "How to answer: Name at least 1–2 features you skipped and explain why they are lower priority for Version 1 (1–2 sentences).",
      },
    ],
  },
  {
    number: 4,
    title: "Something Goes Wrong",
    brief: "A surprise challenge hit your product based on your earlier choices. Pick your response and explain your pivot.",
    maxPoints: 20,
    questions: [
      {
        key: "response",
        label: "What will you do, and what changes in your plan?",
        hint: "How to answer: Describe the concrete action your team will take, which feature or launch step changes, and what you will tell students or college staff (2–3 sentences).",
      },
      {
        key: "why",
        label: "Why is this the smartest move, and what is the trade-off?",
        hint: "How to answer: Explain why this beats the other options and honestly state what you are giving up or postponing to make it work (2 sentences).",
      },
    ],
  },
  {
    number: 5,
    title: "The Grand Product Launch",
    brief: "Name your app, finalize your features, and write a crisp launch pitch.",
    maxPoints: 25,
    questions: [
      {
        key: "pitch",
        label: "Pitch your product: who is it for, what problem does it solve, and why will students use it?",
        hint: "How to answer: Give a clear 3-sentence startup pitch covering your target student, the #1 pain point you fix, and the main benefit they get on Day 1.",
      },
      {
        key: "next",
        label: "What makes it better than today's options, and what will you improve next?",
        hint: "How to answer: Compare it against WhatsApp groups/noticeboards, then name one concrete feature or improvement you would build in Version 2 (2 sentences).",
      },
    ],
  },
];

export const roundDef = (n: number): RoundDef => ROUNDS[n - 1];

export interface CustomProblem {
  code: string;
  title: string;
}

export interface CustomFeature {
  code: string;
  name: string;
  cost: number;
  detail: string;
}

export interface SubmissionPayload {
  answers: Record<string, string>;
  /** Round 1: ranked, most important first. */
  problems?: string[];
  primaryProblem?: string;
  affectedYears?: string[];
  customProblems?: CustomProblem[];
  /** Round 2 */
  persona?: string;
  firstProblem?: number;
  /** Rounds 3 and 5 */
  features?: string[];
  topThree?: string[];
  firstFeature?: string;
  justifications?: Record<string, string>;
  customFeatures?: CustomFeature[];
  /** Round 4 */
  option?: string;
  /** Round 5 */
  productName?: string;
}

const words = (s: string) => s.toLowerCase().split(/\s+/).filter(Boolean);

/** A deliberately low bar: it blocks blanks and filler, not short or simple English. */
export function explanationError(text: string, short = false): string | null {
  const t = text.trim();
  const w = words(t);
  const [minWords, minChars] = short ? [2, 6] : [4, 15];
  if (w.length < minWords || t.length < minChars) return `Please write at least ${minWords} words.`;
  if (new Set(w).size < Math.min(minWords, 3)) return "Please write a real explanation, not repeated words.";
  if (t.length > 1200) return "Please keep this under 1200 characters.";
  return null;
}

const isUnique = (xs: string[]) => new Set(xs).size === xs.length;

export function coinTotal(codes: string[], customFeatures: CustomFeature[] = []): number {
  const customMap = new Map(customFeatures.map((f) => [f.code, f]));
  return codes.reduce((sum, c) => sum + (featureByCode.get(c)?.cost ?? customMap.get(c)?.cost ?? 0), 0);
}

/** Returns field -> message. Empty object means the submission is valid. */
export function validateSubmission(
  round: number,
  p: SubmissionPayload,
  eventOptions: string[] = [],
): Record<string, string> {
  const def = roundDef(round);
  const errors: Record<string, string> = {};
  if (!def) return { form: "Unknown round." };

  const seen = new Map<string, string>();
  for (const q of def.questions) {
    const value = p.answers?.[q.key] ?? "";
    const err = explanationError(value, q.short);
    if (err) errors[q.key] = err;
    else {
      const norm = words(value).join(" ");
      if (seen.has(norm)) errors[q.key] = "This repeats another answer. Answer this question specifically.";
      seen.set(norm, q.key);
    }
  }

  if (round === 1) {
    const customProbMap = new Map((p.customProblems ?? []).map((cp) => [cp.code, cp]));
    const list = p.problems ?? [];
    if (list.length !== 3 || !isUnique(list) || !list.every((c) => problemByCode.has(c) || customProbMap.has(c)))
      errors.problems = "Select exactly three different problems.";
    if (!p.primaryProblem || !list.includes(p.primaryProblem)) errors.primaryProblem = "Choose your primary problem from your three.";
    const years = p.affectedYears ?? [];
    if (!years.length || !isUnique(years) || !years.every((y) => personaByCode.has(y)))
      errors.affectedYears = "Select which students are affected.";
  }

  if (round === 2) {
    if (!p.persona || !personaByCode.has(p.persona)) errors.persona = "Choose a target student.";
    if (![1, 2, 3].includes(p.firstProblem ?? 0)) errors.firstProblem = "Choose the most important need.";
  }

  if (round === 3 || round === 5) {
    const customFeats = p.customFeatures ?? [];
    const customFeatMap = new Map(customFeats.map((cf) => [cf.code, cf]));
    const validCustom = customFeats.every(
      (cf) => cf.name.trim().length >= 2 && cf.name.trim().length <= 60 && [10, 15, 20].includes(cf.cost),
    );
    const list = p.features ?? [];
    const top = p.topThree ?? [];
    if (!validCustom) errors.features = "Custom features need a name (2–60 chars) and cost of 10, 15, or 20 coins.";
    else if (list.length < 3 || !isUnique(list) || !list.every((c) => featureByCode.has(c) || customFeatMap.has(c)))
      errors.features = "Select at least three features.";
    else if (coinTotal(list, customFeats) > MAX_COINS) errors.features = `You are over the ${MAX_COINS}-coin budget.`;
    if (top.length !== 3 || !isUnique(top) || !top.every((c) => list.includes(c)))
      errors.topThree = "Rank your top three from the selected features.";
  }

  if (round === 3) {
    if (!p.firstFeature || !(p.topThree ?? []).includes(p.firstFeature))
      errors.firstFeature = "Choose your first release from your top three.";
  }

  if (round === 4 && (!p.option || !eventOptions.includes(p.option))) errors.option = "Choose a response.";

  if (round === 5) {
    const name = p.productName?.trim() ?? "";
    if (name.length < 2 || name.length > 40) errors.productName = "Give your product a name (2 to 40 characters).";
  }

  return errors;
}

/** Drops anything the client sent that this round does not use. */
export function cleanPayload(round: number, p: SubmissionPayload): SubmissionPayload {
  const def = roundDef(round);
  const answers = Object.fromEntries(def.questions.map((q) => [q.key, (p.answers[q.key] ?? "").trim()]));
  switch (round) {
    case 1: {
      const customProblems = (p.customProblems ?? [])
        .filter((cp) => (p.problems ?? []).includes(cp.code))
        .map((cp) => ({ code: cp.code, title: cp.title.trim() }));
      return {
        answers,
        problems: p.problems,
        primaryProblem: p.primaryProblem,
        affectedYears: p.affectedYears,
        ...(customProblems.length ? { customProblems } : {}),
      };
    }
    case 2:
      return { answers, persona: p.persona, firstProblem: p.firstProblem };
    case 3: {
      const customFeatures = (p.customFeatures ?? [])
        .filter((cf) => (p.features ?? []).includes(cf.code))
        .map((cf) => ({ code: cf.code, name: cf.name.trim(), cost: cf.cost, detail: cf.detail.trim() }));
      return {
        answers,
        features: p.features,
        topThree: p.topThree,
        firstFeature: p.firstFeature,
        justifications: p.justifications
          ? Object.fromEntries((p.features ?? []).filter((c) => p.justifications?.[c]?.trim()).map((c) => [c, p.justifications![c].trim()]))
          : undefined,
        ...(customFeatures.length ? { customFeatures } : {}),
      };
    }
    case 4:
      return { answers, option: p.option };
    default: {
      const customFeatures = (p.customFeatures ?? [])
        .filter((cf) => (p.features ?? []).includes(cf.code))
        .map((cf) => ({ code: cf.code, name: cf.name.trim(), cost: cf.cost, detail: cf.detail.trim() }));
      return {
        answers,
        productName: p.productName!.trim(),
        features: p.features,
        topThree: p.topThree,
        ...(customFeatures.length ? { customFeatures } : {}),
      };
    }
  }
}

/** Human-readable decisions, used by the admin view and the evaluator. */
export function describeDecisions(round: number, p: SubmissionPayload): { label: string; value: string }[] {
  const customFeats = new Map((p.customFeatures ?? []).map((cf) => [cf.code, cf]));
  const customProbs = new Map((p.customProblems ?? []).map((cp) => [cp.code, cp]));
  const feature = (c: string) => {
    const builtIn = featureByCode.get(c);
    if (builtIn) return builtIn.name;
    const cf = customFeats.get(c);
    return cf ? `${cf.name} (custom, ${cf.cost} coins${cf.detail ? ` — ${cf.detail}` : ""})` : c;
  };
  const problem = (c: string) => problemByCode.get(c)?.title ?? customProbs.get(c)?.title ?? c;
  const persona = (c: string) => personaByCode.get(c)?.name ?? c;
  const out: { label: string; value: string }[] = [];
  const add = (label: string, value: string) => out.push({ label, value });

  if (round === 1) {
    add("Top three problems (ranked)", (p.problems ?? []).map((c, i) => `${i + 1}. ${problem(c)}`).join("; "));
    add("Primary problem", problem(p.primaryProblem ?? ""));
    add("Students affected", (p.affectedYears ?? []).map(persona).join(", "));
  }
  if (round === 2) {
    add("Target user", persona(p.persona ?? ""));
    add("Most important need", p.answers[`problem${p.firstProblem}`] ?? "");
  }
  if (round === 3 || round === 5) {
    if (round === 5) add("Product name", p.productName ?? "");
    add("Selected features", (p.features ?? []).map(feature).join(", "));
    add("Coins spent", `${coinTotal(p.features ?? [], p.customFeatures ?? [])} of ${MAX_COINS}`);
    add("Top three (ranked)", (p.topThree ?? []).map((c, i) => `${i + 1}. ${feature(c)}`).join("; "));
    if (round === 3) add("First release", feature(p.firstFeature ?? ""));
  }
  if (round === 4) add("Selected response", p.option ?? "");
  return out;
}
