"use client";

import { useState } from "react";
import { ConfirmButton, Timer } from "../client";
import { getTopic, TOPICS } from "@/lib/content";
import { roundDef } from "@/lib/rounds";
import type { AdminDashboard } from "@/lib/types";

type Run = (url: string, body: unknown) => Promise<boolean>;

export function Controls({ data, run, busy, offset }: { data: AdminDashboard; run: Run; busy: boolean; offset: React.RefObject<number> }) {
  const { session, rounds, events, teams, queue } = data;
  const [eventId, setEventId] = useState("");
  const [custom, setCustom] = useState({ title: "", scenario: "", options: "" });
  const current = rounds.find((r) => r.number === session.currentRound);
  const control = (body: object) => run("/api/admin/control", body);
  const clock = (command: string, extra: object = {}) => control({ action: "clock", command, ...extra });

  const active = teams.filter((t) => t.started);
  const submitted = current ? teams.filter((t) => t.rounds[current.number - 1].submitted).length : 0;
  const waiting = current ? active.filter((t) => !t.rounds[current.number - 1].submitted) : [];
  const stats: [string, string | number][] = [
    ["Registered students", teams.reduce((n, t) => n + t.members.length, 0)],
    ["Registered teams", teams.length],
    ["Active teams", active.length],
    ["Submitted this round", submitted],
    ["Not yet submitted", waiting.length],
    ["Current round", session.currentRound || "—"],
    ["Evaluations pending", queue.pending + queue.processing],
    ["Evaluations done", queue.evaluated + queue.needs_review],
  ];

  const topicCounts = TOPICS.map((t) => ({
    topic: t,
    count: teams.filter((team) => team.topic === t.id).length,
  }));

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card p-3">
            <dt className="text-xs text-slate-400">{label}</dt>
            <dd className="text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="card space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">Teams by Industry</h2>
        <div className="flex flex-wrap gap-2">
          {topicCounts.map(({ topic, count }) => (
            <span key={topic.id} className={`rounded-full border px-3 py-1 text-xs font-semibold ${topic.badgeClass}`}>
              {topic.emoji} {topic.shortName}: <strong>{count}</strong>
            </span>
          ))}
        </div>
      </section>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Competition: <span className="text-sky-300">{session.status}</span></h2>
          {current && current.status !== "pending" && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400">Round {current.number} {current.status}</span>
              <Timer big endsAt={current.endsAt} remaining={current.remainingSeconds} paused={current.status === "paused"} offset={offset} />
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={busy || session.status === "finished"} onClick={() => control({ action: "registration", open: !session.registrationOpen })}>
            {session.registrationOpen ? "Close registration" : "Open registration"}
          </button>
          <label className="btn">
            <input type="checkbox" checked={session.allowSolo} onChange={(e) => control({ action: "allow_solo", allow: e.target.checked })} />
            Allow one-person teams
          </label>
          {session.status === "setup" && <button className="btn btn-primary" disabled={busy} onClick={() => clock("start_competition")}>Start competition</button>}
          {session.status === "running" && <button className="btn" disabled={busy} onClick={() => clock("pause")}>Pause</button>}
          {session.status === "paused" && <button className="btn btn-primary" disabled={busy} onClick={() => clock("resume")}>Resume</button>}
          {current && (current.status === "active" || current.status === "paused") && (
            <ConfirmButton disabled={busy} onConfirm={() => clock("end_round")}>End round {current.number}</ConfirmButton>
          )}
          {current && session.status === "running" && current.status !== "paused" && (
            <button className="btn" disabled={busy} onClick={() => clock("add_time", { seconds: 120 })}>+2 minutes</button>
          )}
          {session.status !== "setup" && session.status !== "finished" && (
            <ConfirmButton className="btn btn-danger" disabled={busy} onConfirm={() => clock("finish")}>Finish competition</ConfirmButton>
          )}
        </div>
        <div className="grid gap-2 sm:grid-cols-5">
          {rounds.map((r) => (
            <ConfirmButton key={r.number} className={`btn flex-col ${r.number === session.currentRound ? "border-sky-400" : ""}`} confirmText={`Start round ${r.number} now?`}
              disabled={busy || session.status !== "running" || r.status !== "pending"} onConfirm={() => clock("start_round", { round: r.number })}>
              <span>{r.status === "pending" ? "Start" : r.status === "closed" ? "Done" : "Live"}: Round {r.number}</span>
              <span className="text-xs font-normal opacity-70">{roundDef(r.number).title}</span>
            </ConfirmButton>
          ))}
        </div>
        {current && waiting.length > 0 && waiting.length <= 20 && (
          <p className="text-sm text-slate-400">Waiting for: {waiting.map((t) => t.name).join(", ")}</p>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-bold">Round 4 surprise crisis</h2>
        <p className="text-sm text-slate-400">
          {rounds[3]?.eventId
            ? `Active: ${events.find((e) => e.id === rounds[3].eventId)?.title ?? "Industry-specific surprise crises (automatic per team)"}. Students see their industry crisis once Round 4 starts.`
            : "Recommended: reveal industry-specific crises so each team gets the surprise event crafted for their chosen industry."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <ConfirmButton className="btn btn-primary" disabled={busy} confirmText="Reveal industry-specific crises to all teams?" onConfirm={() => control({ action: "reveal_adaptive" })}>
            Reveal industry-specific crises
          </ConfirmButton>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <select className="input max-w-md" value={eventId} onChange={(e) => setEventId(e.target.value)} aria-label="Override with a single challenge">
            <option value="">Or override with one fixed crisis for all teams…</option>
            {events.map((e) => {
              const tag = e.topic ? `${getTopic(e.topic).emoji} ${getTopic(e.topic).shortName}: ` : "";
              return <option key={e.id} value={e.id}>{tag}{e.title}</option>;
            })}
          </select>
          <ConfirmButton className="btn" disabled={busy || !eventId} onConfirm={() => control({ action: "reveal_event", eventId })}>Use fixed crisis</ConfirmButton>
        </div>
        {eventId && <p className="text-sm text-slate-300">{events.find((e) => e.id === eventId)?.scenario}</p>}
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Write your own crisis</summary>
          <div className="mt-2 space-y-2">
            <input className="input" placeholder="Title" value={custom.title} onChange={(e) => setCustom({ ...custom, title: e.target.value })} />
            <textarea className="input" placeholder="What happened (at least 20 characters)" value={custom.scenario} onChange={(e) => setCustom({ ...custom, scenario: e.target.value })} />
            <textarea className="input" placeholder="Response options, one per line (2 to 6)" value={custom.options} onChange={(e) => setCustom({ ...custom, options: e.target.value })} />
            <ConfirmButton disabled={busy} onConfirm={() => control({ action: "custom_event", title: custom.title, scenario: custom.scenario, options: custom.options.split("\n").map((s) => s.trim()).filter(Boolean) })}>
              Reveal custom crisis
            </ConfirmButton>
          </div>
        </details>
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-bold">AI evaluation queue</h2>
        {!data.aiConfigured && <p className="err">GROQ_API_KEY is not set. Submissions are saved and will wait in the queue.</p>}
        <p className="text-sm">
          Pending {queue.pending} · Processing {queue.processing} · Evaluated {queue.evaluated} · Needs review {queue.needs_review} ·{" "}
          <span className={queue.failed ? "text-rose-300" : ""}>Failed {queue.failed}</span>
        </p>
        {data.coolingDownUntil && <p className="text-sm text-amber-300">Groq rate limit reached. Resuming at {new Date(data.coolingDownUntil).toLocaleTimeString()}.</p>}
        {data.lastError && (queue.failed > 0 || queue.pending > 0) && <p className="break-words text-sm text-slate-400">Last error: {data.lastError}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={busy} onClick={() => run("/api/admin/evaluate", { action: "run" })}>{busy ? "Working…" : "Process queue now"}</button>
          <button className="btn" disabled={busy || !queue.failed} onClick={() => run("/api/admin/evaluate", { action: "retry_failed" })}>Retry failed</button>
        </div>
      </section>

      <section className="card space-y-2 border-rose-500/30">
        <h2 className="text-lg font-bold">New workshop</h2>
        <p className="text-sm text-slate-400">Starts an empty competition, for example after a rehearsal. Current teams are archived in the database and disappear from this panel. Export results first.</p>
        <ConfirmButton className="btn btn-danger" disabled={busy} confirmText="Archive current teams and start fresh?" onConfirm={() => control({ action: "new_session", confirm: "NEW" })}>
          Start a new workshop
        </ConfirmButton>
      </section>
    </div>
  );
}
