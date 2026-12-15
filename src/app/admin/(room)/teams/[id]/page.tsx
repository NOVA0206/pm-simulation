"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { api, ApiError, ConfirmButton } from "@/components/client";
import { PhonePreview } from "@/components/PhonePreview";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { DEFAULT_TOPIC, featureByCode, getTopic, isTopicId, type TopicId } from "@/lib/content";
import { describeDecisions, roundDef, ROUNDS, type SubmissionPayload } from "@/lib/rounds";
import type { Evaluation, EventView, JobStatus } from "@/lib/types";

interface Job {
  status: JobStatus;
  attempts: number;
  last_error: string | null;
}

interface Submission {
  id: string;
  round_number: number;
  payload: SubmissionPayload;
  event_snapshot: EventView | null;
  override_score: number | null;
  override_reason: string | null;
  submitted_at: string;
  evaluation_jobs: Job | Job[];
  ai_evaluations: Evaluation[];
}

interface Detail {
  team: {
    id: string;
    name: string;
    topic?: string;
    access_code: string;
    shortlisted: boolean;
    presentation_score: number;
    team_members: { position: number; name: string }[];
    team_scores: { total: number } | { total: number }[];
  };
  submissions: Submission[];
  audit: { id: string; round_number: number; action: string; old_value: number | null; new_value: number | null; reason: string; actor: string; created_at: string }[];
  events: { id: string; type: string; actor: string; created_at: string }[];
}

type Run = (url: string, body: unknown) => Promise<boolean>;
const one = <T,>(v: T | T[]): T => (Array.isArray(v) ? v[0] : v);

function RoundCard({ sub, topic, run, busy }: { sub: Submission; topic: TopicId; run: Run; busy: boolean }) {
  const def = roundDef(sub.round_number);
  const job = one(sub.evaluation_jobs);
  const current = sub.ai_evaluations.find((e) => e.is_current);
  const older = sub.ai_evaluations.filter((e) => !e.is_current);
  const [score, setScore] = useState("");
  const [reason, setReason] = useState("");
  const final = sub.override_score ?? current?.total_score;

  return (
    <article className="card space-y-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">Round {def.number}: {def.title}</h2>
        <p className="text-2xl font-bold">{final ?? "—"}<span className="text-base text-slate-400">/{def.maxPoints}</span></p>
      </header>
      <p className="text-xs text-slate-400">Submitted {new Date(sub.submitted_at).toLocaleString()} · Evaluation: {job?.status.replace("_", " ")}</p>

      {sub.event_snapshot && (
        <div className="rounded-xl border border-rose-500/30 p-3 text-sm">
          <strong>Surprise event: {sub.event_snapshot.title}</strong>
          <p className="text-slate-400">{sub.event_snapshot.scenario}</p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3 text-sm">
          <h3 className="eyebrow">Original submission</h3>
          {describeDecisions(def.number, sub.payload).map((d) => <p key={d.label}><span className="text-slate-400">{d.label}:</span> {d.value}</p>)}
          {def.questions.map((q) => (
            <div key={q.key}>
              <p className="font-semibold text-slate-300">{q.label}</p>
              <p className="whitespace-pre-wrap break-words">{sub.payload.answers[q.key]}</p>
            </div>
          ))}
          {Object.entries(sub.payload.justifications ?? {}).map(([code, text]) => (
            <div key={code}>
              <p className="font-semibold text-slate-300">Why {featureByCode.get(code)?.name}?</p>
              <p className="whitespace-pre-wrap break-words">{text}</p>
            </div>
          ))}
          {def.number === 5 && (
            <PhonePreview
              topic={topic}
              name={sub.payload.productName ?? ""}
              features={sub.payload.features ?? []}
              topThree={sub.payload.topThree ?? []}
              customFeatures={sub.payload.customFeatures}
            />
          )}
        </div>

        <div className="min-w-0 space-y-3 text-sm">
          <h3 className="eyebrow">AI evaluation</h3>
          {!current && <p className="break-words text-slate-400">No AI evaluation yet.{job?.last_error && ` Last error: ${job.last_error}`}</p>}
          {current && (
            <>
              {current.needs_manual_review && <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-amber-200">Needs manual review. {current.review_note}</p>}
              <table className="w-full">
                <tbody>
                  {current.criteria.map((c) => (
                    <tr key={c.name} className="border-b border-slate-800 align-top">
                      <td className="py-1.5 pr-2"><p className="font-semibold">{c.name}</p><p className="text-slate-400">{c.reason}</p></td>
                      <td className="py-1.5 text-right font-bold">{c.score}/{c.maximum}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>{current.reasoning_summary}</p>
              {current.strengths.length > 0 && <div><p className="font-semibold text-emerald-300">Strengths</p><ul className="list-disc pl-5">{current.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
              {current.improvements.length > 0 && <div><p className="font-semibold text-amber-300">Could improve</p><ul className="list-disc pl-5">{current.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
              <p className="text-xs text-slate-500">{current.model} · prompt {current.prompt_version} · retries {current.retry_count} · {new Date(current.created_at).toLocaleTimeString()}</p>
              {older.length > 0 && <p className="text-xs text-slate-500">Earlier AI scores: {older.map((e) => e.total_score).join(", ")}</p>}
            </>
          )}

          <div className="space-y-2 rounded-xl border border-slate-700 p-3">
            <p className="font-semibold">Override score</p>
            {sub.override_score !== null && <p className="text-amber-300">Overridden to {sub.override_score}: {sub.override_reason}</p>}
            <div className="flex gap-2">
              <input className="input max-w-24" type="number" min={0} max={def.maxPoints} placeholder={`0–${def.maxPoints}`} value={score} onChange={(e) => setScore(e.target.value)} aria-label="New score" />
              <input className="input" placeholder="Reason (saved in the audit log)" aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn" disabled={busy || score === "" || reason.trim().length < 5} onClick={() => run("/api/admin/score", { type: "override", submissionId: sub.id, score: Number(score), reason })}>Save override</button>
              {sub.override_score !== null && (
                <button className="btn" disabled={busy || reason.trim().length < 5} onClick={() => run("/api/admin/score", { type: "override", submissionId: sub.id, score: null, reason })}>Remove override</button>
              )}
              <button className="btn" disabled={busy} onClick={() => run("/api/admin/evaluate", { action: "reevaluate", submissionId: sub.id })}>
                {current ? "Run AI again" : "Run AI now"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<Detail | null>(null);
  const [loadError, setLoadError] = useState("");
  const [edit, setEdit] = useState<{ name: string; members: string[] } | null>(null);
  const [pres, setPres] = useState({ defence: 0, answers: 0, reason: "" });

  const refresh = useCallback(async () => {
    try {
      setData(await api<Detail>(`/api/admin/teams/${id}`));
      setLoadError("");
    } catch (e) {
      setLoadError((e as ApiError).message);
    }
  }, [id]);

  useEffect(() => {
    void refresh();
    const t = setInterval(refresh, 10_000);
    return () => clearInterval(t);
  }, [refresh]);

  const { run, busy, error } = useAdminAction(refresh);
  if (!data) return <main className="p-10 text-center text-slate-400">{loadError || "Loading…"}</main>;

  const { team, submissions } = data;
  const teamTopic: TopicId = isTopicId(team.topic) ? team.topic : DEFAULT_TOPIC;
  const scenario = getTopic(teamTopic);
  const members = [...team.team_members].sort((a, b) => a.position - b.position).map((m) => m.name);
  const url = `/api/admin/teams/${id}`;
  const missing = ROUNDS.filter((r) => !submissions.some((s) => s.round_number === r.number));

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      <Link href="/admin" className="text-sm text-slate-400 hover:text-slate-200">← Control room</Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold">{team.name}</h1>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${scenario.badgeClass}`}>
              {scenario.emoji} {scenario.name} · {scenario.companyName}
            </span>
          </div>
          <p className="text-slate-400">{members.join(", ")} · access code <span className="font-mono">{team.access_code}</span></p>
        </div>
        <p className="text-3xl font-bold">{one(team.team_scores)?.total ?? 0}<span className="text-base text-slate-400">/100</span></p>
      </header>
      {error && <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200" role="alert">{error.message}</p>}

      <section className="card space-y-3">
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => setEdit(edit ? null : { name: team.name, members: [0, 1, 2].map((i) => members[i] ?? "") })}>Edit team</button>
          <button className="btn" disabled={busy} onClick={() => run(url, { action: "shortlist", value: !team.shortlisted })}>
            {team.shortlisted ? "★ Shortlisted (remove)" : "Shortlist to present"}
          </button>
          <ConfirmButton className="btn btn-danger" disabled={busy} confirmText="Remove this team from the competition?"
            onConfirm={async () => { if (await run(url, { action: "remove" })) window.location.assign("/admin"); }}>
            Remove team
          </ConfirmButton>
          {missing.map((r) => (
            <button key={r.number} className="btn" disabled={busy} onClick={() => run(url, { action: "allow_late", round: r.number })} title="Lets only this team submit this round after it closed">
              Allow late Round {r.number}
            </button>
          ))}
        </div>
        {edit && (
          <div className="space-y-2">
            <input className="input" aria-label="Team name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            {edit.members.map((m, i) => (
              <input key={i} className="input" aria-label={`Student ${i + 1}`} placeholder={`Student ${i + 1}`} value={m} onChange={(e) => setEdit({ ...edit, members: edit.members.map((x, j) => (j === i ? e.target.value : x)) })} />
            ))}
            <button className="btn btn-primary" disabled={busy} onClick={async () => { if (await run(url, { action: "edit", name: edit.name, members: edit.members.filter((m) => m.trim()) })) setEdit(null); }}>Save</button>
          </div>
        )}
        <div className="flex flex-wrap items-end gap-3 border-t border-slate-800 pt-3">
          <p className="w-full text-sm font-semibold">Presentation points: {team.presentation_score}/5 <span className="font-normal text-slate-400">(added to Round 5, which stays capped at 25)</span></p>
          <label className="text-sm">Defending decisions (0–3)
            <select className="input" value={pres.defence} onChange={(e) => setPres({ ...pres, defence: Number(e.target.value) })}>{[0, 1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select>
          </label>
          <label className="text-sm">Answering questions (0–2)
            <select className="input" value={pres.answers} onChange={(e) => setPres({ ...pres, answers: Number(e.target.value) })}>{[0, 1, 2].map((n) => <option key={n}>{n}</option>)}</select>
          </label>
          <input className="input max-w-sm" placeholder="Reason" aria-label="Presentation reason" value={pres.reason} onChange={(e) => setPres({ ...pres, reason: e.target.value })} />
          <button className="btn" disabled={busy || pres.reason.trim().length < 5} onClick={() => run("/api/admin/score", { type: "presentation", teamId: id, ...pres })}>Save presentation score</button>
        </div>
      </section>

      {submissions.length === 0 && <p className="card text-slate-400">No submissions yet.</p>}
      {submissions.map((s) => <RoundCard key={s.id} sub={s} topic={teamTopic} run={run} busy={busy} />)}

      <section className="card text-sm">
        <h2 className="mb-2 text-lg font-bold">Audit history</h2>
        {data.audit.map((a) => (
          <p key={a.id} className="border-t border-slate-800 py-1">
            {new Date(a.created_at).toLocaleTimeString()} · Round {a.round_number} {a.action.replace("_", " ")}: {a.old_value ?? "—"} → {a.new_value ?? "AI score"} · {a.reason} <span className="text-slate-500">({a.actor})</span>
          </p>
        ))}
        {data.events.map((e) => (
          <p key={e.id} className="border-t border-slate-800 py-1 text-slate-400">{new Date(e.created_at).toLocaleTimeString()} · {e.type.replace(/_/g, " ")} <span className="text-slate-500">({e.actor})</span></p>
        ))}
      </section>
    </main>
  );
}
