"use client";

import Link from "next/link";
import { useState } from "react";
import { getTopic, TOPICS } from "@/lib/content";
import type { AdminDashboard, AdminTeamRow } from "@/lib/types";

const FILTERS: Record<string, (t: AdminTeamRow, round: number) => boolean> = {
  "All teams": () => true,
  "Active teams": (t) => t.started,
  Submitted: (t, r) => Boolean(r && t.rounds[r - 1].submitted),
  Pending: (t, r) => Boolean(r && !t.rounds[r - 1].submitted),
  "Evaluation failed": (t) => t.rounds.some((r) => r.job === "failed"),
};

function evaluationStatus(t: AdminTeamRow): [string, string] {
  const jobs = t.rounds.map((r) => r.job);
  if (jobs.includes("failed")) return ["Failed", "text-rose-300"];
  if (jobs.includes("needs_review")) return ["Needs review", "text-amber-300"];
  if (jobs.includes("processing")) return ["Processing", "text-sky-300"];
  if (jobs.includes("pending")) return ["Pending", "text-slate-300"];
  if (jobs.includes("evaluated")) return ["Evaluated", "text-emerald-300"];
  return ["—", "text-slate-500"];
}

const th = "px-2 py-2 text-left text-xs font-semibold uppercase text-slate-400";
const td = "px-2 py-2 align-top text-sm";

const teamLink = (t: AdminTeamRow) => (
  <Link href={`/admin/teams/${t.id}`} className="font-semibold text-sky-300 hover:underline">{t.name}</Link>
);

const TopicBadge = ({ topic }: { topic: AdminTeamRow["topic"] }) => {
  const t = getTopic(topic);
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${t.badgeClass}`}>
      <span>{t.emoji}</span>
      <span>{t.shortName}</span>
    </span>
  );
};

export function TeamsTable({ data }: { data: AdminDashboard }) {
  const [filter, setFilter] = useState("All teams");
  const [topicFilter, setTopicFilter] = useState("all");
  const [search, setSearch] = useState("");
  const round = data.session.currentRound;
  const rows = data.teams
    .filter(
      (t) =>
        FILTERS[filter](t, round) &&
        (topicFilter === "all" || t.topic === topicFilter) &&
        t.name.toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) => a.registeredAt.localeCompare(b.registeredAt));

  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap gap-2">
        <input className="input max-w-xs" placeholder="Search team" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input max-w-52" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter">
          {Object.keys(FILTERS).map((f) => <option key={f}>{f}</option>)}
        </select>
        <select className="input max-w-52" value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} aria-label="Filter by industry">
          <option value="all">All industries</option>
          {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.emoji} {t.name}</option>)}
        </select>
        <span className="self-center text-sm text-slate-400">{rows.length} shown</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>{["Team", "Industry", "Members", "Registered", "Current round", "Submission", "Evaluation", "Total", "Rank"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const [status, color] = evaluationStatus(t);
              return (
                <tr key={t.id} className="border-t border-slate-800">
                  <td className={td}>{teamLink(t)}</td>
                  <td className={td}><TopicBadge topic={t.topic} /></td>
                  <td className={td}>{t.members.join(", ")}</td>
                  <td className={td}>{new Date(t.registeredAt).toLocaleTimeString()}</td>
                  <td className={td}>{!t.started ? "Not started" : round || "Waiting"}</td>
                  <td className={td}>{round ? (t.rounds[round - 1].submitted ? "Submitted" : "Pending") : "—"}</td>
                  <td className={`${td} ${color}`}>{status}</td>
                  <td className={`${td} font-bold`}>{t.total}</td>
                  <td className={td}>{t.rank}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const SORTS = ["Total", "Round 1", "Round 2", "Round 3", "Round 4", "Round 5"];

export function Leaderboard({ data }: { data: AdminDashboard }) {
  const [sort, setSort] = useState(0);
  const [topicFilter, setTopicFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Any status");
  const rows = data.teams
    .filter(
      (t) =>
        t.name.toLowerCase().includes(search.toLowerCase()) &&
        (topicFilter === "all" || t.topic === topicFilter) &&
        (status === "Any status" || evaluationStatus(t)[0] === status),
    )
    .sort((a, b) => (sort ? (b.rounds[sort - 1].score ?? -1) - (a.rounds[sort - 1].score ?? -1) : a.rank - b.rank));

  return (
    <div className="space-y-4">
      {data.topicWinners.length > 0 && (
        <section className="card space-y-2.5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-amber-300">Current Industry Leaders (Certificate Winners)</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {data.topicWinners.map((w) => {
              const t = getTopic(w.topic);
              return (
                <div key={w.topic} className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-2.5 text-xs">
                  <p className="font-semibold text-slate-300">{t.emoji} {t.shortName}</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-white">{w.teamName}</p>
                  <p className="text-sky-300">{w.total} / 100</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input className="input max-w-xs" placeholder="Search team" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="input max-w-52" value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} aria-label="Filter by industry">
            <option value="all">All industries</option>
            {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.emoji} {t.name}</option>)}
          </select>
          <select className="input max-w-44" value={sort} onChange={(e) => setSort(Number(e.target.value))} aria-label="Sort by">
            {SORTS.map((s, i) => <option key={s} value={i}>Sort: {s}</option>)}
          </select>
          <select className="input max-w-44" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Evaluation status">
            {["Any status", "Evaluated", "Pending", "Processing", "Needs review", "Failed"].map((s) => <option key={s}>{s}</option>)}
          </select>
          <a className="btn" href="/api/admin/export">Export CSV</a>
          <span className="text-xs text-slate-500">Private. Do not project this screen.</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>{["Rank", "Team", "Industry", "Members", "R1 /20", "R2 /15", "R3 /20", "R4 /20", "R5 /25", "Total", "AI status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const [label, color] = evaluationStatus(t);
                return (
                  <tr key={t.id} className="border-t border-slate-800">
                    <td className={`${td} font-bold`}>{t.rank}</td>
                    <td className={td}>{teamLink(t)}{t.shortlisted && <span className="ml-1 text-amber-300" title="Shortlisted to present">★</span>}</td>
                    <td className={td}><TopicBadge topic={t.topic} /></td>
                    <td className={`${td} text-slate-400`}>{t.members.join(", ")}</td>
                    {t.rounds.map((r, i) => (
                      <td key={i} className={td} title={r.overridden ? "Instructor override" : undefined}>
                        {r.score ?? (r.submitted ? <span className="text-amber-300">…</span> : "–")}{r.overridden && "*"}
                      </td>
                    ))}
                    <td className={`${td} text-base font-bold`}>{t.total}</td>
                    <td className={`${td} ${color}`}>{label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">“…” = awaiting evaluation (not counted yet), “–” = not submitted, * = overridden. Ties: Round 5, then Rounds 1+2, then Round 4, then earlier final submission.</p>
      </section>
    </div>
  );
}
