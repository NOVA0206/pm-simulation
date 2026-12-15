// Shared competition constants and topic-aware helpers.
// Surprise events live only in the database so students cannot read them in advance.

import {
  ALL_FEATURES,
  DEFAULT_TOPIC,
  featureByCode,
  getTopic,
  isTopicId,
  personaByCode,
  problemByCode,
  TOPIC_IDS,
  topicById,
  TOPICS,
  type FeatureIconKey,
  type TopicFeature,
  type TopicId,
  type TopicScenario,
} from "./topics";

export {
  ALL_FEATURES,
  DEFAULT_TOPIC,
  featureByCode,
  getTopic,
  isTopicId,
  personaByCode,
  problemByCode,
  TOPIC_IDS,
  topicById,
  TOPICS,
  type FeatureIconKey,
  type TopicFeature,
  type TopicId,
  type TopicScenario,
};

export const COMPETITION_NAME = "Product Wars 2026";
export const COMPETITION_TAGLINE = "7 Industries. 1 Championship.";

export const MAX_COINS = 100;
export const OWN_RESPONSE = "Our own response";
export const ADAPTIVE_EVENT_CODE = "ADAPTIVE";

export interface TailoredFeature {
  code: string;
  name: string;
  cost: number;
  detail: string;
  sample: string;
  icon: FeatureIconKey;
  tag: string | null;
  relevance: number;
}

/**
 * Sorts and tags a topic's feature catalogue dynamically based on each team's
 * Round 1 (problems & affected segments) and Round 2 (chosen persona) decisions.
 */
export function tailoredFeaturesForTeam(
  topicId: TopicId,
  history: Record<
    number,
    {
      problems?: string[];
      primaryProblem?: string;
      affectedYears?: string[];
      persona?: string;
      customProblems?: { code: string; title: string }[];
    }
  >,
): { items: TailoredFeature[]; contextNote: string | null } {
  const scenario = getTopic(topicId);
  const r1 = history[1];
  const r2 = history[2];
  const primaryProblem = r1?.primaryProblem;
  const topProblems = new Set(r1?.problems ?? []);
  const targetPersona = r2?.persona ?? r1?.affectedYears?.[0];
  const personaName = targetPersona ? personaByCode.get(targetPersona)?.name : null;
  const customProbTitle = r1?.customProblems?.find((cp) => cp.code === primaryProblem)?.title;
  const primaryTitle = (primaryProblem ? problemByCode.get(primaryProblem)?.title : null) ?? customProbTitle ?? null;

  const items: TailoredFeature[] = scenario.features.map((f) => {
    let relevance = 0;
    let tag: string | null = null;
    if (primaryProblem && f.problems.includes(primaryProblem)) {
      relevance += 3;
      tag = "Matches your #1 problem";
    } else if (f.problems.some((p) => topProblems.has(p))) {
      relevance += 2;
      tag = "Matches your chosen problems";
    }
    if (targetPersona && f.personas.includes(targetPersona)) {
      relevance += 1;
      if (!tag && personaName) tag = `Fits ${personaName}`;
    }
    return {
      code: f.code,
      name: f.name,
      cost: f.cost,
      detail: f.detail,
      sample: f.sample,
      icon: f.icon,
      tag,
      relevance,
    };
  });

  items.sort((a, b) => b.relevance - a.relevance);

  const parts: string[] = [];
  if (personaName) parts.push(personaName);
  if (primaryTitle) parts.push(primaryTitle);
  const contextNote = parts.length ? `Tailored to your choices: ${parts.join(" · ")}` : null;

  return { items, contextNote };
}

/**
 * Selects the industry-specific surprise event for a team when Round 4 is in
 * automatic topic-matched mode (ADAPTIVE).
 */
export function pickTopicEvent<T extends { code: string; topic?: string | null }>(
  events: T[],
  topicId: TopicId,
): T | null {
  const pool = events.filter((e) => e.code !== ADAPTIVE_EVENT_CODE);
  if (!pool.length) return null;
  const matched = pool.find((e) => e.topic === topicId);
  return matched ?? pool[0];
}
