"use client";

import { Award, CheckCircle2, Hourglass, Lock, Trophy, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError, Timer, useLive } from "@/components/client";
import { PhonePreview } from "@/components/PhonePreview";
import { Baseline, CompanyBrief } from "@/components/Research";
import { RoundForm } from "@/components/RoundForm";
import { COMPETITION_NAME, getTopic } from "@/lib/content";
import { roundDef } from "@/lib/rounds";
import type { StudentResults, StudentState } from "@/lib/types";

function ResultsReport({ results, teamName }: { results: StudentResults; teamName: string }) {
  return (
    <section className="space-y-4">
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Your Team Evaluation</p>
            <h2 className="text-2xl font-bold">{teamName} — Score Report</h2>
          </div>
          <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 px-5 py-3 text-right">
            <p className="text-xs uppercase tracking-wider text-amber-300">Total Score</p>
            <p className="text-3xl font-extrabold text-white">
              {results.total} <span className="text-base font-normal text-slate-400">/ 100</span>
            </p>
          </div>
        </div>

        {/* Ranking gate: hidden until instructor reveals the Champions */}
        {results.ranking ? (
          <div className="rounded-2xl border border-emerald-400/50 bg-emerald-500/10 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-6 w-6 text-amber-400" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">Official Ranking Revealed</p>
                  <p className="text-xl font-extrabold text-white">
                    Rank #{results.ranking.rank} <span className="text-sm font-normal text-slate-300">of {results.ranking.totalTeams} teams</span>
                  </p>
                </div>
              </div>
              {results.presentation > 0 && (
                <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200">
                  Presentation bonus: +{results.presentation}/5
                </span>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-3 pt-1">
              {results.ranking.champions.map((c) => {
                const t = getTopic(c.topic);
                return (
                  <div key={c.rank} className="rounded-xl border border-slate-700/70 bg-slate-950/60 px-3 py-2 text-sm">
                    <span className="font-bold text-amber-300">#{c.rank}</span>{" "}
                    <span className="font-semibold text-white">{c.name}</span>{" "}
                    <span className="text-slate-400">({c.total}/100)</span>
                    <p className="mt-0.5 text-xs text-slate-400">{t.emoji} {t.shortName}</p>
                  </div>
                );
              })}
            </div>
            {results.ranking.topicWinners.length > 0 && (
              <div className="border-t border-emerald-500/20 pt-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Award className="h-4 w-4" /> Industry Winners
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {results.ranking.topicWinners.map((w) => {
                    const t = getTopic(w.topic);
                    return (
                      <div key={w.topic} className="rounded-xl border border-slate-700/60 bg-slate-950/50 px-3 py-2 text-xs">
                        <p className="font-semibold text-sky-300">{t.emoji} {t.awardTitle}</p>
                        <p className="mt-0.5 text-slate-200"><strong>{w.teamName}</strong> · {w.total}/100</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-950/60 p-4 text-sm text-slate-300">
            <Lock className="h-5 w-5 shrink-0 text-amber-400" />
            <p>
              <strong>Rankings are hidden for now.</strong> You can review your team&apos;s scores and AI evaluation below — official rankings and industry winners will unlock automatically once your instructor reveals the Champions!
            </p>
          </div>
        )}
      </div>

      {/* Round-by-round AI Evaluation Cards */}
      <div className="space-y-3">
        {results.rounds.map((r) => {
          const def = roundDef(r.round);
          const pending = r.status === "pending" || r.status === "processing";
          return (
            <div key={r.round} className="card space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="eyebrow">Round {r.round}</p>
                  <h3 className="text-lg font-bold">{def.title}</h3>
                </div>
                <div className="text-right">
                  {r.score !== null ? (
                    <p className="text-xl font-extrabold text-sky-300">
                      {r.score} <span className="text-sm font-normal text-slate-400">/ {r.maximum}</span>
                    </p>
                  ) : (
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
                      {r.status === "missing" ? "Not submitted (0)" : pending ? "Evaluating…" : "Pending review"}
                    </span>
                  )}
                </div>
              </div>

              {r.reasoningSummary && (
                <p className="text-sm text-slate-200">{r.reasoningSummary}</p>
              )}

              {r.criteria.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {r.criteria.map((c) => (
                    <div key={c.name} className="rounded-xl bg-slate-950/60 p-2.5 text-xs">
                      <div className="flex justify-between font-semibold text-slate-200">
                        <span>{c.name}</span>
                        <span className="text-sky-300">{c.score}/{c.maximum}</span>
                      </div>
                      <p className="mt-1 text-slate-400">{c.reason}</p>
                    </div>
                  ))}
                </div>
              )}

              {(r.strengths.length > 0 || r.improvements.length > 0) && (
                <div className="grid gap-2 pt-1 text-xs sm:grid-cols-2">
                  {r.strengths.length > 0 && (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-2.5">
                      <p className="font-bold text-emerald-300">Strengths</p>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-300">
                        {r.strengths.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {r.improvements.length > 0 && (
                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-2.5">
                      <p className="font-bold text-amber-300">Could Improve</p>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-300">
                        {r.improvements.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Notice({ title, children, done }: { title: string; children?: React.ReactNode; done?: boolean }) {
  const Icon = done ? CheckCircle2 : Hourglass;
  return (
    <section className="card py-10 text-center">
      <Icon className={`mx-auto mb-3 h-10 w-10 ${done ? "text-emerald-400" : "text-slate-400"}`} />
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mt-2 text-slate-400">{children}</div>
    </section>
  );
}

export default function Play() {
  const router = useRouter();
  const { data, error, refresh, offset } = useLive<StudentState>("/api/student/state", 8000);
  const [startError, setStartError] = useState("");

  useEffect(() => {
    if (error?.status === 401) router.replace("/");
  }, [error, router]);

  if (!data) return <main className="p-10 text-center text-slate-400">{error ? error.message : "Loading…"}</main>;

  const { team, competition, round, submittedRounds } = data;
  const scenario = getTopic(team.topic);
  const def = round ? roundDef(round.number) : null;
  const submitted = round ? submittedRounds.includes(round.number) : false;
  const paused = competition.status === "paused";

  async function start() {
    setStartError("");
    try {
      await api("/api/student/start", {});
      await refresh();
    } catch (e) {
      setStartError((e as ApiError).message);
    }
  }

  async function leave() {
    await api("/api/student/logout", {}).catch(() => {});
    router.replace("/");
  }

  let body: React.ReactNode;
  if (!team.started) {
    body = (
      <section className="card space-y-4 text-center">
        <div>
          <h2 className="text-2xl font-bold">Welcome, Team {team.name}</h2>
          <p className="mt-1.5 text-sm text-slate-300">
            Write down your access code. Teammates can use it to join on their own phone, or to get back in.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Five rounds, 20 minutes each. Explain every decision — there is no single right answer.
          </p>
        </div>
        <CompanyBrief topic={team.topic} />
        <Baseline stats={data.stats} />
        <button className="btn btn-primary w-full py-3 text-base" disabled={competition.status !== "running"} onClick={start}>Start Competition</button>
        {competition.status !== "running" && <p className="text-sm text-slate-400">The button unlocks when your instructor starts the competition.</p>}
        {startError && <p className="err" role="alert">{startError}</p>}
      </section>
    );
  } else if (competition.status === "finished" && !data.canSubmit) {
    body = (
      <>
        <Notice title="The competition is complete" done>
          {competition.winnersRevealed ? "The champions have been announced. Well played!" : "Review your team's evaluation below. Rankings unlock once the champions are revealed."}
        </Notice>
        {data.results && <ResultsReport results={data.results} teamName={team.name} />}
      </>
    );
  } else if (!round || !def || round.status === "pending") {
    body = <Notice title="Get ready">The next round will appear here when your instructor starts it.</Notice>;
  } else {
    let work: React.ReactNode;
    if (submitted) {
      work = (
        <>
          <Notice title="Your response has been submitted successfully." done>
            {def.number < 5 ? "Wait for your instructor to start the next round." : "That was the final round. Watch the screen for the champions."}
          </Notice>
          {def.number === 5 && data.history[5] && (
            <PhonePreview
              topic={team.topic}
              name={data.history[5].productName ?? ""}
              features={data.history[5].features ?? []}
              topThree={data.history[5].topThree ?? []}
              customFeatures={data.history[5].customFeatures}
            />
          )}
          {def.number === 5 && data.results && (
            <ResultsReport results={data.results} teamName={team.name} />
          )}
        </>
      );
    } else if (def.number === 4 && !data.event) {
      work = <Notice title="A surprise crisis is incoming…">Wait for your instructor to reveal the Round 4 challenge.</Notice>;
    } else if (data.canSubmit || paused) {
      work = (
        <>
          {paused && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-center text-amber-200" role="status">The competition is paused.</p>}
          <RoundForm key={`${team.accessCode}-${def.number}`} round={def.number} topic={team.topic} teamKey={team.accessCode} event={data.event} history={data.history} stats={data.stats} disabled={!data.canSubmit} onSubmitted={refresh} />
        </>
      );
    } else {
      work = <Notice title="Time is up for this round">If your team could not submit, tell your instructor. Your draft is still saved on this device.</Notice>;
    }
    body = (
      <>
        <section className="card flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Round {def.number} of 5 · {def.maxPoints} pts</p>
            <h2 className="text-2xl font-bold">{def.title}</h2>
            <p className="text-sm text-slate-300">{def.brief}</p>
          </div>
          {!submitted && <Timer endsAt={round.endsAt} remaining={round.remainingSeconds} paused={round.status === "paused"} offset={offset} />}
        </section>
        {work}
      </>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">{COMPETITION_NAME}</p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{team.name}</h1>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${scenario.badgeClass}`}>
              {scenario.emoji} {scenario.name} · {scenario.companyName}
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-400"><Users className="h-4 w-4" />{team.members.join(", ")}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Team access code</p>
          <p className="font-mono text-lg font-bold tracking-widest">{team.accessCode}</p>
        </div>
      </header>

      {error && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200" role="status">Reconnecting… your draft is safe on this device.</p>}

      {team.started && (
        <ol className="grid grid-cols-5 gap-1" aria-label="Round progress">
          {[1, 2, 3, 4, 5].map((n) => (
            <li key={n} className={`rounded-lg border px-1 py-1.5 text-center text-xs ${submittedRounds.includes(n) ? "border-emerald-500/50 text-emerald-300" : n === competition.currentRound ? "border-sky-400 text-sky-200" : "border-slate-700 text-slate-500"}`}>
              Round {n}{submittedRounds.includes(n) && " ✓"}
            </li>
          ))}
        </ol>
      )}

      {body}

      <button className="mx-auto block text-xs text-slate-500 underline" onClick={leave}>Leave this device</button>
    </main>
  );
}
