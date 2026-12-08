// Fictional workshop data shown to students. Identical for every team.
// No weights or "correct answers" belong here: this file ships to the browser.

export const BASELINE = [
  { label: "Registered students", value: "5,000" },
  { label: "Monthly active users", value: "1,200" },
  { label: "Event registration completion", value: "24%" },
  { label: "Satisfaction", value: "2.9 / 5" },
];

export const PROBLEMS = [
  { code: "P01", title: "Students cannot find classrooms easily", detail: "New students wander across blocks looking for lecture halls and labs." },
  { code: "P02", title: "Students miss important college announcements", detail: "Timetable and room changes get buried in noticeboards and chat groups." },
  { code: "P03", title: "Students struggle to find study notes", detail: "Notes and past papers are scattered across drives with broken links." },
  { code: "P04", title: "Students do not know about upcoming events", detail: "People hear about workshops and fests after registration closes." },
  { code: "P05", title: "Students struggle to find project teammates", detail: "There is no way to find teammates with the skills a project needs." },
  { code: "P06", title: "Students cannot find canteen information", detail: "Menu and availability are unknown until you walk there." },
  { code: "P07", title: "Students lose track of assignment deadlines", detail: "Deadlines are posted in many places and get missed." },
  { code: "P08", title: "Students cannot locate lost belongings", detail: "There is no central lost-and-found." },
  { code: "P09", title: "Students miss examination updates", detail: "Seating and hall-ticket news is posted late on a slow portal." },
  { code: "P10", title: "Students have difficulty finding college resources", detail: "Library, scholarship and internship information is hard to find." },
];

export const REVIEWS = [
  ["FY", 2, "My lecture room changed from B-204 to C-108 and nobody told us. Half the class missed 20 minutes."],
  ["SY", 2, "Spent two hours asking seniors for Data Structures notes. Half the drive links were dead."],
  ["SY", 3, "I wanted to join the AI workshop but saw the poster a day late."],
  ["TY", 2, "Our final-year project starts next week and I still cannot find a designer or backend partner."],
  ["FY", 2, "Four buildings have the same room numbers. New students need a classroom finder."],
  ["SY", 1, "Lost 10 marks because a lab deadline was only on a random noticeboard."],
  ["TY", 2, "The exam seating chart went up at 11 PM on a portal that would not open on mobile."],
  ["FY", 3, "Walked 10 minutes to the canteen in a short break and lunch was sold out."],
  ["SY", 2, "With six subjects, tracking every assignment date in my head is impossible."],
  ["FY", 3, "Left my calculator in Lab 3. Nobody knew where lost items are recorded."],
  ["TY", 2, "An internship drive was announced on an old noticeboard. Only 12 students knew."],
  ["SY", 2, "Event registration takes seven steps and crashes on mobile data."],
  ["FY", 2, "Holiday and timetable changes get buried under 200 memes in our class group."],
  ["SY", 3, "One clean place for verified notes and old question papers would save me hours."],
  ["TY", 2, "I have no time for cluttered menus. I need teammates, important updates and deadlines fast."],
].map(([year, rating, text], i) => ({ id: `R${i + 1}`, year: year as string, rating: rating as number, text: text as string }));

export const FEEDBACK = [
  { from: "Student Council", text: "Over 60% of first-year complaints in month one are about finding classrooms and missing room changes." },
  { from: "Coding Club", text: "400 students were interested in our hackathon but only 96 finished registering." },
  { from: "Second-year class representative", text: "Every Sunday night students ask me for notes and when Monday's assignment is due." },
  { from: "Final-year mentor", text: "Project teams are formed randomly at the last minute because students cannot discover each other." },
  { from: "Academic Office", text: "One in three students still misses official exam schedule updates." },
];

export const PERSONAS = [
  { code: "FY", name: "First-year student", summary: "New to campus and still learning how things work.", needs: ["Cannot easily find classrooms", "Misses announcements"] },
  { code: "SY", name: "Second-year student", summary: "Heavier coursework and wants to join campus activities.", needs: ["Needs study material", "Wants event information", "Struggles with assignments"] },
  { code: "TY", name: "Third-year student", summary: "Focused on projects and career.", needs: ["Needs project teammates", "Wants internship information", "Has limited time"] },
];

export const FEATURES = [
  { code: "F01", name: "Classroom finder", cost: 20, detail: "Find any room or lab with directions.", sample: "Block B, Room 204 · 3 min walk", problems: ["P01", "P10"], personas: ["FY"] },
  { code: "F02", name: "Notes sharing", cost: 15, detail: "Semester-wise notes and past papers.", sample: "Data Structures, Unit 3 · 142 downloads", problems: ["P03", "P10"], personas: ["SY", "FY"] },
  { code: "F03", name: "College event calendar", cost: 15, detail: "Events, clubs and registration.", sample: "AI Hackathon · Fri 4 PM · 18 seats left", problems: ["P04"], personas: ["SY", "FY"] },
  { code: "F04", name: "Canteen menu", cost: 10, detail: "Daily menu and prices.", sample: "Today: Veg Thali · ₹60", problems: ["P06"], personas: ["FY", "SY"] },
  { code: "F05", name: "Lost and found", cost: 10, detail: "Report and claim lost items.", sample: "Found: calculator in Lab 3", problems: ["P08"], personas: ["FY"] },
  { code: "F06", name: "Assignment reminders", cost: 15, detail: "Deadline tracker with alerts.", sample: "DBMS assignment due tomorrow", problems: ["P07", "P09"], personas: ["SY", "TY"] },
  { code: "F07", name: "Project partner finder", cost: 20, detail: "Match teammates by skill.", sample: "3 students with React skills", problems: ["P05"], personas: ["TY", "SY"] },
  { code: "F08", name: "College announcements", cost: 15, detail: "Official verified alerts.", sample: "Exam seating is now available", problems: ["P02", "P09"], personas: ["FY", "SY", "TY"] },
];

export const MAX_COINS = 100;
export const OWN_RESPONSE = "Our own response";
export const ADAPTIVE_EVENT_CODE = "ADAPTIVE";

export const featureByCode = new Map(FEATURES.map((f) => [f.code, f]));
export const problemByCode = new Map(PROBLEMS.map((p) => [p.code, p]));
export const personaByCode = new Map(PERSONAS.map((p) => [p.code, p]));

export interface TailoredFeature {
  code: string;
  name: string;
  cost: number;
  detail: string;
  sample: string;
  tag: string | null;
  relevance: number;
}

/**
 * Sorts and tags the feature catalogue dynamically based on each team's
 * Round 1 (problems & affected students) and Round 2 (chosen persona) decisions.
 */
export function tailoredFeaturesForTeam(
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
  const r1 = history[1];
  const r2 = history[2];
  const primaryProblem = r1?.primaryProblem;
  const topProblems = new Set(r1?.problems ?? []);
  const targetPersona = r2?.persona ?? r1?.affectedYears?.[0];
  const personaName = targetPersona ? personaByCode.get(targetPersona)?.name : null;
  const customProbTitle = r1?.customProblems?.find((cp) => cp.code === primaryProblem)?.title;
  const primaryTitle = (primaryProblem ? problemByCode.get(primaryProblem)?.title : null) ?? customProbTitle ?? null;

  const items: TailoredFeature[] = FEATURES.map((f) => {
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
    return { code: f.code, name: f.name, cost: f.cost, detail: f.detail, sample: f.sample, tag, relevance };
  });

  // Sort most relevant features first, preserving original order within ties
  items.sort((a, b) => b.relevance - a.relevance);

  const parts: string[] = [];
  if (personaName) parts.push(personaName);
  if (primaryTitle) parts.push(primaryTitle);
  const contextNote = parts.length ? `Tailored to your choices: ${parts.join(" · ")}` : null;

  return { items, contextNote };
}

/** Maps each seeded surprise event code (E01-E08) to the team choices that trigger it. */
const EVENT_TRIGGERS: Record<string, { features: string[]; personas: string[]; problems: string[]; minFeatures?: number }> = {
  E01: { features: ["F01", "F08"], personas: ["FY"], problems: ["P01", "P02"] },
  E02: { features: ["F01", "F05"], personas: ["FY"], problems: ["P01"], minFeatures: 5 },
  E03: { features: ["F04"], personas: ["FY", "SY"], problems: ["P06"] },
  E04: { features: ["F01", "F07"], personas: ["TY"], problems: ["P05"], minFeatures: 4 },
  E05: { features: ["F03", "F06"], personas: ["SY"], problems: ["P04", "P07"] },
  E06: { features: ["F02", "F03", "F07"], personas: ["SY", "TY"], problems: ["P03", "P05"] },
  E07: { features: ["F03", "F05", "F08"], personas: ["SY"], problems: ["P04", "P08"] },
  E08: { features: ["F02", "F08", "F03"], personas: ["TY", "SY"], problems: ["P02", "P03", "P09"] },
};

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Randomly selects a surprise event for a team from the situations that match
 * their Round 1–3 choices (deterministically seeded per team so refreshes stay stable).
 */
export function pickAdaptiveEvent<T extends { code: string }>(
  events: T[],
  teamId: string,
  history: Record<number, { problems?: string[]; primaryProblem?: string; persona?: string; features?: string[] }>,
): T | null {
  const pool = events.filter((e) => e.code !== ADAPTIVE_EVENT_CODE);
  if (!pool.length) return null;

  const chosenFeatures = new Set(history[3]?.features ?? []);
  const chosenProblems = new Set([
    ...(history[1]?.problems ?? []),
    ...(history[1]?.primaryProblem ? [history[1].primaryProblem] : []),
  ]);
  const persona = history[2]?.persona;

  const scored = pool.map((e) => {
    const rule = EVENT_TRIGGERS[e.code];
    if (!rule) return { event: e, score: 1 };
    let score = 0;
    for (const f of rule.features) if (chosenFeatures.has(f)) score += 3;
    for (const p of rule.problems) if (chosenProblems.has(p)) score += 2;
    if (persona && rule.personas.includes(persona)) score += 2;
    if (rule.minFeatures && chosenFeatures.size >= rule.minFeatures) score += 2;
    return { event: e, score };
  });

  // Take the top matching situations (score > 0), or all events if none matched
  const matched = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  const candidates = (matched.length >= 2 ? matched.slice(0, Math.min(4, matched.length)) : matched.length === 1 ? matched : scored).map((s) => s.event);

  const idx = stableHash(`${teamId}:${Array.from(chosenFeatures).sort().join(",")}`) % candidates.length;
  return candidates[idx];
}
