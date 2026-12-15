"use client";

import { useState } from "react";
import { getTopic, type TopicId } from "@/lib/content";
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

export function CompanyBrief({ topic }: { topic: TopicId }) {
  const t = getTopic(topic);
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3.5 text-left">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xl" aria-hidden="true">{t.emoji}</span>
          <h3 className="text-base font-bold text-white">{t.companyName}</h3>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${t.badgeClass}`}>{t.name}</span>
        </div>
        <p className="mt-1.5 text-sm text-slate-300">{t.situation}</p>
        <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200">
          <strong>Core challenge:</strong> {t.challenge}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {t.metrics.map((m) => (
          <div key={m.label} className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-3 text-left">
            <dt className="text-xs text-slate-400">{m.label}</dt>
            <dd className="text-lg font-bold text-sky-200">{m.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Personas({ topic }: { topic: TopicId }) {
  const t = getTopic(topic);
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {t.personas.map((p) => (
        <div key={p.code} className="rounded-xl border border-slate-700/60 bg-slate-950/40 p-3">
          <h3 className="font-bold">{p.name}</h3>
          <p className="text-sm text-slate-400">{p.summary}</p>
          <ul className="mt-2 list-disc pl-5 text-sm">{p.needs.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      ))}
    </div>
  );
}

const TABS = ["Problems", "Reviews", "Feedback", "Personas", "Competitors"] as const;

export function ResearchRoom({ topic, stats }: { topic: TopicId; stats: WorkshopStats }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Problems");
  const t = getTopic(topic);
  return (
    <section className="card space-y-3">
      <CompanyBrief topic={topic} />
      <div className="flex flex-wrap gap-2 pt-1" role="tablist">
        {TABS.map((name) => (
          <button key={name} type="button" role="tab" aria-selected={name === tab} className={`btn ${name === tab ? "btn-primary" : ""}`} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className="max-h-80 space-y-2 overflow-y-auto text-sm">
        {tab === "Problems" && t.problems.map((p) => (
          <p key={p.code}><strong>{p.title}.</strong> <span className="text-slate-400">{p.detail}</span></p>
        ))}
        {tab === "Reviews" && t.reviews.map((r) => (
          <p key={r.id} className="rounded-lg bg-slate-950/50 p-2"><span className="text-amber-300">{r.rating}/5 · {r.segment}</span> — {r.text}</p>
        ))}
        {tab === "Feedback" && t.feedback.map((f) => (
          <p key={f.from} className="rounded-lg bg-slate-950/50 p-2"><strong>{f.from}:</strong> {f.text}</p>
        ))}
        {tab === "Personas" && <Personas topic={topic} />}
        {tab === "Competitors" && (
          <div className="grid gap-2.5 sm:grid-cols-3">
            {t.competitors.map((c) => (
              <div key={c.name} className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3">
                <h4 className="font-bold text-white">{c.name}</h4>
                <p className="mt-1 text-xs text-emerald-300"><strong>Strength:</strong> {c.strength}</p>
                <p className="mt-1 text-xs text-rose-300"><strong>Weakness:</strong> {c.weakness}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      <details className="border-t border-slate-800 pt-2 text-xs text-slate-400">
        <summary className="cursor-pointer font-semibold">Live championship pulse</summary>
        <div className="mt-2"><Baseline stats={stats} /></div>
      </details>
    </section>
  );
}
