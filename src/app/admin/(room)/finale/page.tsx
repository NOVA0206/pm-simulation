"use client";

import confetti from "canvas-confetti";
import { motion, MotionConfig } from "framer-motion";
import { Award, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ConfirmButton, useLive } from "@/components/client";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { COMPETITION_NAME, COMPETITION_TAGLINE, getTopic } from "@/lib/content";
import type { AdminDashboard, AdminTeamRow, TopicWinner } from "@/lib/types";

const PLACES = [
  { title: "PRODUCT CHAMPION", badge: "#1", height: "md:h-72", color: "from-amber-300 via-amber-400 to-orange-500", glow: "shadow-[0_0_50px_rgba(251,191,36,0.35)]", order: "md:order-2" },
  { title: "RUNNER-UP", badge: "#2", height: "md:h-56", color: "from-slate-200 to-slate-400", glow: "shadow-[0_0_30px_rgba(203,213,225,0.2)]", order: "md:order-1" },
  { title: "SECOND RUNNER-UP", badge: "#3", height: "md:h-44", color: "from-orange-400 to-orange-700", glow: "shadow-[0_0_30px_rgba(249,115,22,0.25)]", order: "md:order-3" },
];

function Podium({ winners, topicWinners }: { winners: AdminTeamRow[]; topicWinners: TopicWinner[] }) {
  // Reveal only places that actually exist, quickly & dramatically: 3rd -> 2nd -> 1st.
  const count = winners.length;
  const [revealedCount, setRevealedCount] = useState(0);

  useEffect(() => {
    setRevealedCount(0);
    if (!count) return;
    const timers = Array.from({ length: count }, (_, i) =>
      setTimeout(() => setRevealedCount(i + 1), 350 + i * 550),
    );
    return () => timers.forEach(clearTimeout);
  }, [count]);

  useEffect(() => {
    if (count === 0 || revealedCount < count) return;
    const burst = (x: number, angle: number) =>
      confetti({
        particleCount: 110,
        spread: 75,
        angle,
        origin: { x, y: 0.62 },
        colors: ["#fbbf24", "#f97316", "#38bdf8", "#34d399"],
        disableForReducedMotion: true,
      });
    burst(0.5, 90);
    const timers = [
      setTimeout(() => { burst(0.18, 60); burst(0.82, 120); }, 220),
      setTimeout(() => burst(0.5, 90), 550),
    ];
    return () => timers.forEach(clearTimeout);
  }, [revealedCount, count]);

  if (!count) {
    return <p className="mt-10 text-slate-400">No teams to rank yet.</p>;
  }

  return (
    <MotionConfig reducedMotion="user">
      <ol className="mt-10 flex flex-col items-stretch justify-center gap-4 md:flex-row md:items-end">
        {PLACES.map((place, i) => {
          const team = winners[i];
          if (!team) return null;
          const topic = getTopic(team.topic);
          const revealStep = count - i;
          const visible = revealedCount >= revealStep;
          return (
            <li key={place.title} className={`flex-1 max-w-sm mx-auto w-full ${place.order}`}>
              {visible && (
                <motion.div
                  initial={{ opacity: 0, y: 70, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 260, damping: 18 }}
                >
                  <p className="eyebrow">{place.badge} · {place.title}</p>
                  <h2 className="mt-1 break-words text-3xl font-extrabold md:text-4xl">{team.name}</h2>
                  <p className="mt-1">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${topic.badgeClass}`}>
                      {topic.emoji} {topic.name}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-slate-300">{team.members.join(" · ")}</p>
                  <div className={`mt-3 flex flex-col items-center justify-center rounded-t-3xl bg-gradient-to-b py-5 text-slate-950 ${place.color} ${place.glow} ${place.height}`}>
                    <Trophy className="h-10 w-10" />
                    <p className="text-5xl font-extrabold">{team.total}</p>
                    <p className="font-bold">out of 100</p>
                  </div>
                </motion.div>
              )}
            </li>
          );
        })}
      </ol>

      {revealedCount >= count && topicWinners.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="mt-12 text-left"
        >
          <h2 className="flex items-center justify-center gap-2 text-center text-xl font-extrabold text-amber-300">
            <Award className="h-6 w-6" /> Industry Winners · Special Recognition
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topicWinners.map((w) => {
              const t = getTopic(w.topic);
              return (
                <div key={w.topic} className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    {t.emoji} {t.awardTitle}
                  </p>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-white">{w.teamName}</h3>
                    <span className="font-mono text-sm font-bold text-amber-300">{w.total}/100</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{w.members.join(" · ")}</p>
                </div>
              );
            })}
          </div>
        </motion.section>
      )}
    </MotionConfig>
  );
}

export default function Finale() {
  const { data, error, refresh } = useLive<AdminDashboard>("/api/admin/dashboard", 5000);
  const { run, busy, error: actionError } = useAdminAction(refresh);

  if (!data) return <main className="p-10 text-center text-slate-400">{error ? error.message : "Loading…"}</main>;
  const revealed = data.session.winnersRevealed;

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-8 text-center">
      <p className="eyebrow">{COMPETITION_NAME} · {COMPETITION_TAGLINE}</p>
      <h1 className="mt-2 text-4xl font-extrabold md:text-6xl">{revealed ? "Your Champions" : "The Grand Finale"}</h1>
      {revealed ? (
        <Podium winners={data.teams.slice(0, 3)} topicWinners={data.topicWinners} />
      ) : (
        <div className="mt-10 space-y-4">
          <ConfirmButton className="btn btn-primary px-10 py-5 text-2xl" confirmText="Click again to reveal" disabled={busy || !data.teams.length} onConfirm={() => run("/api/admin/control", { action: "reveal_winners" })}>
            REVEAL THE CHAMPIONS
          </ConfirmButton>
          {actionError?.status === 428 && (
            <div className="mx-auto max-w-md rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm text-amber-200" role="alert">
              <p>{actionError.message}</p>
              <ConfirmButton className="btn mt-2" onConfirm={() => run("/api/admin/control", { action: "reveal_winners", force: true })}>Reveal anyway</ConfirmButton>
            </div>
          )}
          {actionError && actionError.status !== 428 && <p className="err">{actionError.message}</p>}
        </div>
      )}
      <p className="mt-12 flex justify-center gap-4 text-xs text-slate-500">
        <Link href="/admin" className="underline">Control room</Link>
        {revealed && <button className="underline" onClick={() => run("/api/admin/control", { action: "hide_winners" })}>Hide again</button>}
      </p>
    </main>
  );
}
