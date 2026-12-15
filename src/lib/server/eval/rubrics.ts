import "server-only";

// Bump when rubric or prompt text changes, so stored evaluations stay traceable.
// Do not change mid-competition: every team must be judged by the same version.
export const PROMPT_VERSION = "2026-12-v2-multi-industry";

export interface RubricCriterion {
  name: string;
  full: string;
}

export const RUBRICS: Record<number, { focus: string; criteria: RubricCriterion[] }> = {
  1: {
    focus: "Can the team find a real customer problem in the industry research and defend why it matters most?",
    criteria: [
      { name: "Problem identification", full: "A specific, real customer problem is stated clearly and matches the selected primary problem. It describes a user pain point, not a feature." },
      { name: "Evidence-based reasoning", full: "Points to specific customer reviews, stakeholder feedback, or business metrics from the scenario pack that really support the choice. Nothing is invented." },
      { name: "User understanding", full: "Says which user segments are affected and what actually happens to them." },
      { name: "Explanation quality", full: "The reasons connect logically, including a sensible reason for setting the other problems aside." },
    ],
  },
  2: {
    focus: "Does the team understand one target user persona well enough to choose what to solve first?",
    criteria: [
      { name: "Persona understanding", full: "Describes the chosen user persona's situation accurately and consistently with the scenario." },
      { name: "User problem identification", full: "Three distinct, plausible problems or needs that this particular user faces." },
      { name: "Reasoning and justification", full: "Clear reason for solving the #1 need first and for prioritising this persona over the other two." },
    ],
  },
  3: {
    focus: "Does the team build a focused solution to its chosen user's problems within the development budget?",
    criteria: [
      { name: "Relevance to user problems", full: "Selected features clearly solve the problems of the chosen user from earlier rounds, or a change of direction is explained." },
      { name: "Feature prioritisation", full: "The ranking and first release follow from user need, with a clear reason for what ships first." },
      { name: "Budget reasoning", full: "Coins are spent deliberately. Trade-offs show awareness of value vs cost. Unspent coins are fine if explained." },
      { name: "Trade-off awareness", full: "Names what was left out and gives a real reason, including what is sacrificed by leaving it out." },
    ],
  },
  4: {
    focus: "Can the team adapt sensibly under pressure when a business or product crisis hits?",
    criteria: [
      { name: "Problem response", full: "The response addresses the actual crisis in their industry, not a different one." },
      { name: "Practicality", full: "A product team could realistically execute this with limited time and resources." },
      { name: "Understanding consequences", full: "Identifies what is sacrificed or postponed, who is affected, and what could go wrong." },
      { name: "Quality of reasoning", full: "Explains why this beats other options, stays consistent with earlier decisions or explains the pivot, and communicates honestly with users or partners." },
    ],
  },
  5: {
    focus: "Is this a clear, coherent, well-positioned product that follows from the team's own journey?",
    criteria: [
      { name: "Product clarity", full: "A reader immediately understands what the product does and for whom." },
      { name: "Connection to original problem", full: "The product solves the problem found in earlier rounds, or the change is explained." },
      { name: "Feature strategy", full: "The features and top three form a focused Version 1 plan that fits the user and the problem." },
      { name: "User value", full: "Concrete reasons a customer would choose it over existing competitors or alternatives in this industry." },
      { name: "Final reasoning", full: "Decisions are consistent across all five rounds, and the next Version 2 improvement is sensible and justified." },
    ],
  },
};

export const SCORE_SCALE = [
  "5 = clear, specific, sensible and well supported. Simple English is enough for a 5.",
  "4 = good, with one small gap.",
  "3 = reasonable but general; some reasoning is missing.",
  "2 = weak: mostly claims with little reasoning.",
  "1 = barely relevant, or only repeats the question.",
  "0 = missing, nonsense, or completely off topic.",
];

export const PRINCIPLES = [
  "Reward logical reasoning, clear explanations, customer understanding, practical business thinking, awareness of trade-offs, and thoughtful prioritisation.",
  "Evaluate every team against the same core Product Management standards regardless of which of the 7 industries they chose. Do not favour one industry over another.",
  "There is no single correct answer. Any choice can earn full marks if it is well justified. Never mark a team down because you would have chosen differently.",
  "Students are undergraduate college students. Judge them by a fair, beginner-friendly standard.",
  "Never judge spelling, grammar, vocabulary or writing style. Professional Product Management jargon is not required.",
  "Length is not quality. Do not reward long answers that are irrelevant or repetitive.",
  "Penalise unsupported assumptions where they matter, and contradictions between the decisions and the explanations.",
  "An answer that only repeats the question must not receive full marks.",
];
