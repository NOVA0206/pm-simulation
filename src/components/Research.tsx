"use client";

import { useState } from "react";
import { FEEDBACK, PERSONAS, PROBLEMS, REVIEWS } from "@/lib/content";
import type { WorkshopStats } from "@/lib/types";

export function Baseline({ stats }: { stats: WorkshopStats }) {
  const items = [
    { label: "Registered students", value: stats.registeredStudents.toLocaleString() },
    { label: "Active teams", value: stats.activeTeams.toLocaleString() },
    { label: "Teams started", value: stats.teamsStarted.toLocaleString() },
    {
      label: stats.currentRound > 0 ? `Round ${stats.currentRound} submissions` : "Total submissions",
      value: stats.roundSubmissions.toLocaleString(),
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((b) => (
        <div key={b.label} className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-3">
          <dt className="text-xs text-slate-400">{b.label}</dt>
          <dd className="text-xl font-bold">{b.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Personas() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {PERSONAS.map((p) => (
        <div key={p.code} className="rounded-xl border border-slate-700/60 bg-slate-950/40 p-3">
          <h3 className="font-bold">{p.name}</h3>
          <p className="text-sm text-slate-400">{p.summary}</p>
          <ul className="mt-2 list-disc pl-5 text-sm">{p.needs.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      ))}
    </div>
  );
}

const TABS = ["Problems", "Reviews", "Feedback", "Personas"] as const;

export function ResearchRoom({ stats }: { stats: WorkshopStats }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Problems");
  return (
    <section className="card">
      <Baseline stats={stats} />
      <div className="my-3 flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={t === tab} className={`btn ${t === tab ? "btn-primary" : ""}`} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="max-h-80 space-y-2 overflow-y-auto text-sm">
        {tab === "Problems" && PROBLEMS.map((p) => (
          <p key={p.code}><strong>{p.title}.</strong> <span className="text-slate-400">{p.detail}</span></p>
        ))}
        {tab === "Reviews" && REVIEWS.map((r) => (
          <p key={r.id} className="rounded-lg bg-slate-950/50 p-2"><span className="text-amber-300">{r.rating}/5 · {r.year}</span> — {r.text}</p>
        ))}
        {tab === "Feedback" && FEEDBACK.map((f) => (
          <p key={f.from} className="rounded-lg bg-slate-950/50 p-2"><strong>{f.from}:</strong> {f.text}</p>
        ))}
        {tab === "Personas" && <Personas />}
      </div>
    </section>
  );
}
