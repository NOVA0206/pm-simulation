"use client";

import { useEffect, useState } from "react";
import { api, ApiError, ConfirmButton } from "./client";
import { PhonePreview } from "./PhonePreview";
import { Personas, ResearchRoom } from "./Research";
import { featureByCode, getTopic, MAX_COINS, OWN_RESPONSE, problemByCode, tailoredFeaturesForTeam, type TopicId } from "@/lib/content";
import { coinTotal, describeDecisions, explanationError, roundDef, validateSubmission, type Question, type SubmissionPayload } from "@/lib/rounds";
import type { EventView, WorkshopStats } from "@/lib/types";

function initialDraft(key: string, round: number, history: Record<number, SubmissionPayload>): SubmissionPayload {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
  } catch {
    // Private mode or corrupt draft: start fresh.
  }
  // Round 5 starts from the team's Round 3 features (including custom features).
  if (round === 5 && history[3]) {
    return {
      answers: {},
      features: history[3].features,
      topThree: history[3].topThree,
      customFeatures: history[3].customFeatures,
    };
  }
  return { answers: {} };
}

/** Tap to add in order, tap again to remove. */
const toggleRanked = (list: string[], code: string) =>
  list.includes(code) ? list.filter((c) => c !== code) : list.length < 3 ? [...list, code] : list;

export function RoundForm({ round, topic, teamKey, event, history, stats, disabled, onSubmitted }: {
  round: number;
  topic: TopicId;
  teamKey: string;
  event: EventView | null;
  history: Record<number, SubmissionPayload>;
  stats: WorkshopStats;
  disabled: boolean;
  onSubmitted: () => void;
}) {
  const storageKey = `pw26_draft_${teamKey}_${round}`;
  const [draft, setDraft] = useState<SubmissionPayload>(() => initialDraft(storageKey, round, history));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [newProblem, setNewProblem] = useState("");
  const [newFeatName, setNewFeatName] = useState("");
  const [newFeatDetail, setNewFeatDetail] = useState("");
  const [newFeatCost, setNewFeatCost] = useState<10 | 15 | 20>(15);
  const def = roundDef(round);
  const scenario = getTopic(topic);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      // Draft saving is a convenience only.
    }
  }, [draft, storageKey]);

  const set = (patch: Partial<SubmissionPayload>) => setDraft((d) => ({ ...d, ...patch }));
  const answer = (key: string, value: string) => setDraft((d) => ({ ...d, answers: { ...d.answers, [key]: value } }));
  const err = (key: string) => errors[key] && <p className="err" role="alert">{errors[key]}</p>;

  const features = draft.features ?? [];
  const topThree = draft.topThree ?? [];
  const customProblems = draft.customProblems ?? [];
  const customFeatures = draft.customFeatures ?? [];
  const customProbMap = new Map(customProblems.map((cp) => [cp.code, cp]));
  const customFeatMap = new Map(customFeatures.map((cf) => [cf.code, cf]));
  const spent = coinTotal(features, customFeatures);

  function featureName(code: string) {
    return featureByCode.get(code)?.name ?? customFeatMap.get(code)?.name ?? code;
  }

  function problemTitle(code: string) {
    return problemByCode.get(code)?.title ?? customProbMap.get(code)?.title ?? code;
  }

  function toggleFeature(code: string) {
    const on = features.includes(code);
    const cost = featureByCode.get(code)?.cost ?? customFeatMap.get(code)?.cost ?? 0;
    if (!on && spent + cost > MAX_COINS) return;
    set({
      features: on ? features.filter((c) => c !== code) : [...features, code],
      topThree: topThree.filter((c) => !(on && c === code)),
      firstFeature: on && draft.firstFeature === code ? undefined : draft.firstFeature,
    });
  }

  function addCustomProblem() {
    const title = newProblem.trim();
    if (title.length < 4 || customProblems.length >= 3) return;
    const code = `CP${customProblems.length + 1}`;
    const nextCustom = [...customProblems, { code, title }];
    const cur = draft.problems ?? [];
    const nextProblems = cur.length < 3 ? [...cur, code] : cur;
    set({ customProblems: nextCustom, problems: nextProblems });
    setNewProblem("");
  }

  function addCustomFeature() {
    const name = newFeatName.trim();
    if (name.length < 2 || customFeatures.length >= 4) return;
    const code = `CF${customFeatures.length + 1}`;
    const detail = newFeatDetail.trim() || "Your team's custom solution";
    const nextCustom = [...customFeatures, { code, name, cost: newFeatCost, detail }];
    const canAfford = spent + newFeatCost <= MAX_COINS;
    set({
      customFeatures: nextCustom,
      features: canAfford ? [...features, code] : features,
    });
    setNewFeatName("");
    setNewFeatDetail("");
  }

  async function submit() {
    setMessage("");
    const options = event ? [...event.options, OWN_RESPONSE] : [];
    const found = validateSubmission(round, draft, options, topic);
    setErrors(found);
    if (Object.keys(found).length) {
      setMessage("Some answers need more detail. Check the messages in red.");
      return;
    }
    setBusy(true);
    try {
      await api("/api/student/submit", { round, payload: draft });
      try {
        localStorage.removeItem(storageKey);
      } catch {}
      onSubmitted();
    } catch (e) {
      const apiError = e as ApiError;
      setErrors(apiError.fields ?? {});
      setMessage(`${apiError.message} Your draft is saved on this device.`);
      setBusy(false);
      if (apiError.status === 409) onSubmitted();
    }
  }

  const textField = (q: Question) => {
    const value = draft.answers[q.key] ?? "";
    const hint = value ? explanationError(value, q.short) : null;
    return (
      <div key={q.key}>
        <label className="label" htmlFor={q.key}>{q.label}</label>
        {q.hint && <p className="mb-1.5 text-xs leading-relaxed text-sky-200/80">{q.hint}</p>}
        {q.short ? (
          <input id={q.key} className="input" maxLength={1200} value={value} onChange={(e) => answer(q.key, e.target.value)} />
        ) : (
          <textarea id={q.key} className="input min-h-24" maxLength={1200} value={value} onChange={(e) => answer(q.key, e.target.value)} />
        )}
        {err(q.key) || (hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>)}
      </div>
    );
  };

  const questions = round === 2 ? def.questions.filter((q) => !q.short) : def.questions;

  return (
    <div className="space-y-4">
      {round === 1 && <ResearchRoom topic={topic} stats={stats} />}

      {round > 1 && Object.keys(history).length > 0 && (
        <details className="card text-sm">
          <summary className="cursor-pointer font-semibold">Your earlier decisions</summary>
          {Object.entries(history).filter(([n]) => Number(n) < round).map(([n, p]) => (
            <div key={n} className="mt-3">
              <p className="eyebrow">Round {n}</p>
              {describeDecisions(Number(n), p).map((d) => <p key={d.label}><span className="text-slate-400">{d.label}:</span> {d.value}</p>)}
            </div>
          ))}
        </details>
      )}

      <fieldset disabled={disabled || busy} className="min-w-0 space-y-4">
        {round === 1 && (
          <section className="card space-y-4">
            <div>
              <p className="label">Pick your three biggest customer problems, in order of importance ({(draft.problems ?? []).length}/3)</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {[...scenario.problems, ...customProblems.map((cp) => ({ code: cp.code, title: `${cp.title} (Your idea)` }))].map((p) => {
                  const rank = (draft.problems ?? []).indexOf(p.code);
                  return (
                    <button key={p.code} type="button" aria-pressed={rank >= 0} className={`option ${rank >= 0 ? "option-on" : ""}`}
                      onClick={() => {
                        const problems = toggleRanked(draft.problems ?? [], p.code);
                        set({ problems, primaryProblem: problems.includes(draft.primaryProblem ?? "") ? draft.primaryProblem : undefined });
                      }}>
                      {rank >= 0 && <strong className="mr-2 text-sky-300">#{rank + 1}</strong>}{p.title}
                    </button>
                  );
                })}
              </div>
              {customProblems.length < 3 && (
                <div className="mt-3 rounded-xl border border-dashed border-sky-400/40 bg-slate-950/50 p-3">
                  <p className="text-xs font-semibold text-sky-300">Spotted another {scenario.shortName.toLowerCase()} problem? Add it here:</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <input
                      type="text"
                      className="input flex-1 min-w-[200px]"
                      maxLength={100}
                      value={newProblem}
                      onChange={(e) => setNewProblem(e.target.value)}
                      placeholder={scenario.customProblemPlaceholder}
                    />
                    <button type="button" className="btn" disabled={newProblem.trim().length < 4} onClick={addCustomProblem}>
                      + Add problem
                    </button>
                  </div>
                </div>
              )}
              {err("problems")}
            </div>
            <div>
              <p className="label">Which one is your #1 primary problem?</p>
              {!draft.problems?.length && <p className="text-sm text-slate-500">Pick your three problems first.</p>}
              {(draft.problems ?? []).map((c) => (
                <label key={c} className="flex items-center gap-2 py-1 text-sm">
                  <input type="radio" name="primary" checked={draft.primaryProblem === c} onChange={() => set({ primaryProblem: c })} />
                  {problemTitle(c)}
                </label>
              ))}
              {err("primaryProblem")}
            </div>
            <div>
              <p className="label">Which user segments are affected?</p>
              <div className="flex flex-wrap gap-4">
                {scenario.personas.map((p) => (
                  <label key={p.code} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={(draft.affectedYears ?? []).includes(p.code)}
                      onChange={(e) => set({ affectedYears: e.target.checked ? [...(draft.affectedYears ?? []), p.code] : (draft.affectedYears ?? []).filter((c) => c !== p.code) })} />
                    {p.name}
                  </label>
                ))}
              </div>
              {err("affectedYears")}
            </div>
          </section>
        )}

        {round === 2 && (
          <section className="card space-y-4">
            <Personas topic={topic} />
            <div>
              <p className="label">Your primary target user</p>
              <div className="flex flex-wrap gap-2">
                {scenario.personas.map((p) => (
                  <button key={p.code} type="button" aria-pressed={draft.persona === p.code} className={`option ${draft.persona === p.code ? "option-on" : ""}`} onClick={() => set({ persona: p.code })}>
                    {p.name}
                  </button>
                ))}
              </div>
              {err("persona")}
            </div>
            <p className="label">Three needs or struggles this user faces. Mark the #1 most important need with the circle.</p>
            {def.questions.filter((q) => q.short).map((q, i) => (
              <div key={q.key} className="flex items-start gap-3">
                <input type="radio" name="first" className="mt-9" aria-label={`Need ${i + 1} is the most important need`} checked={draft.firstProblem === i + 1} onChange={() => set({ firstProblem: i + 1 })} />
                <div className="flex-1">{textField(q)}</div>
              </div>
            ))}
            {err("firstProblem")}
          </section>
        )}

        {(round === 3 || round === 5) && (() => {
          const { items: tailored, contextNote } = tailoredFeaturesForTeam(topic, history);
          return (
          <section className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="label mb-0">Choose your {scenario.shortName} features (at least 3)</p>
                {contextNote && <p className="mt-0.5 text-xs text-sky-300">{contextNote}</p>}
              </div>
              <p className="rounded-lg bg-slate-950 px-3 py-1 font-mono font-bold text-amber-300">{MAX_COINS - spent} coins left</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ...tailored,
                ...customFeatures.map((cf) => ({
                  code: cf.code,
                  name: cf.name,
                  cost: cf.cost,
                  detail: cf.detail,
                  tag: "Your custom feature",
                })),
              ].map((f) => {
                const on = features.includes(f.code);
                return (
                  <button key={f.code} type="button" aria-pressed={on} disabled={!on && spent + f.cost > MAX_COINS} className={`option disabled:opacity-40 ${on ? "option-on" : ""}`} onClick={() => toggleFeature(f.code)}>
                    <span className="flex justify-between font-semibold"><span>{f.name}</span><span className="text-amber-300">{f.cost}</span></span>
                    <span className="block text-xs text-slate-400">{f.detail}</span>
                    {f.tag && (
                      <span className="mt-1.5 inline-block rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                        ★ {f.tag}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {customFeatures.length < 4 && (
              <div className="rounded-xl border border-dashed border-sky-400/40 bg-slate-950/50 p-3.5 space-y-2.5">
                <div>
                  <p className="text-xs font-semibold text-sky-300">Invent your own feature or solution (optional)</p>
                  <p className="text-[11px] text-slate-400">Think of something not listed above? Add it and pick its build size in coins.</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    className="input"
                    maxLength={60}
                    value={newFeatName}
                    onChange={(e) => setNewFeatName(e.target.value)}
                    placeholder={scenario.customFeaturePlaceholder}
                  />
                  <input
                    type="text"
                    className="input"
                    maxLength={140}
                    value={newFeatDetail}
                    onChange={(e) => setNewFeatDetail(e.target.value)}
                    placeholder="What does it do? (1 short line)"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-slate-400">Size:</span>
                    {([10, 15, 20] as const).map((cost) => (
                      <button
                        key={cost}
                        type="button"
                        onClick={() => setNewFeatCost(cost)}
                        className={`rounded-lg border px-2.5 py-1 font-semibold ${newFeatCost === cost ? "border-amber-400 bg-amber-500/20 text-amber-200" : "border-slate-700 text-slate-400"}`}
                      >
                        {cost === 10 ? "Small" : cost === 15 ? "Medium" : "Big"} · {cost} coins
                      </button>
                    ))}
                  </div>
                  <button type="button" className="btn" disabled={newFeatName.trim().length < 2} onClick={addCustomFeature}>
                    + Add feature
                  </button>
                </div>
              </div>
            )}
            {err("features")}
            {features.length > 0 && (
              <div>
                <p className="label">Tap to rank your top three ({topThree.length}/3)</p>
                <div className="flex flex-wrap gap-2">
                  {features.map((c) => {
                    const rank = topThree.indexOf(c);
                    return (
                      <button key={c} type="button" aria-pressed={rank >= 0} className={`option ${rank >= 0 ? "option-on" : ""}`}
                        onClick={() => {
                          const next = toggleRanked(topThree, c);
                          set({ topThree: next, firstFeature: next.includes(draft.firstFeature ?? "") ? draft.firstFeature : undefined });
                        }}>
                        {rank >= 0 && <strong className="mr-1 text-sky-300">#{rank + 1}</strong>}{featureName(c)}
                      </button>
                    );
                  })}
                </div>
                {err("topThree")}
              </div>
            )}
            {round === 3 && topThree.length > 0 && (
              <div>
                <p className="label">Which feature do you release first?</p>
                {topThree.map((c) => (
                  <label key={c} className="flex items-center gap-2 py-1 text-sm">
                    <input type="radio" name="firstFeature" checked={draft.firstFeature === c} onChange={() => set({ firstFeature: c })} />
                    {featureName(c)}
                  </label>
                ))}
                {err("firstFeature")}
              </div>
            )}
          </section>
          );
        })()}

        {round === 4 && event && (
          <section className="card space-y-3 border-rose-500/40">
            <p className="eyebrow">{scenario.emoji} {scenario.shortName} Crisis</p>
            <h2 className="text-xl font-bold">{event.title}</h2>
            <p className="text-slate-300">{event.scenario}</p>
            <p className="label">Choose your response</p>
            <div className="grid gap-2">
              {[...event.options, OWN_RESPONSE].map((o) => (
                <button key={o} type="button" aria-pressed={draft.option === o} className={`option ${draft.option === o ? "option-on" : ""}`} onClick={() => set({ option: o })}>{o}</button>
              ))}
            </div>
            {err("option")}
          </section>
        )}

        {round === 5 && (
          <section className="card grid gap-4 md:grid-cols-[1fr_auto]">
            <div className="space-y-3">
              <div>
                <label className="label" htmlFor="productName">Product name</label>
                <input id="productName" className="input" maxLength={40} value={draft.productName ?? ""} onChange={(e) => set({ productName: e.target.value })} placeholder={`e.g. ${scenario.companyName} 2.0`} />
                {err("productName")}
              </div>
              <div className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3 text-xs">
                <p className="font-semibold text-slate-200">Competitors to beat in {scenario.name}:</p>
                <ul className="mt-1.5 space-y-1 text-slate-400">
                  {scenario.competitors.map((c) => (
                    <li key={c.name}><strong className="text-slate-200">{c.name}:</strong> {c.weakness}</li>
                  ))}
                </ul>
              </div>
            </div>
            <PhonePreview topic={topic} name={draft.productName ?? ""} features={features} topThree={topThree} customFeatures={customFeatures} />
          </section>
        )}

        <section className="card space-y-4">{questions.map(textField)}</section>

        <div>
          {message && <p className="err mb-2" role="alert">{message}</p>}
          <ConfirmButton className="btn btn-primary w-full py-3 text-base" confirmText="Tap again to submit. You cannot edit afterwards." onConfirm={submit} disabled={disabled || busy}>
            {busy ? "Submitting…" : round === 5 ? "Launch your product" : "Submit round"}
          </ConfirmButton>
        </div>
      </fieldset>
    </div>
  );
}
