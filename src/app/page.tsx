"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/components/client";
import { COMPETITION_NAME, COMPETITION_TAGLINE, TOPICS } from "@/lib/content";

export default function Landing() {
  const router = useRouter();
  const [open, setOpen] = useState<boolean | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [resumable, setResumable] = useState(false);

  useEffect(() => {
    const load = () => api<{ registrationOpen: boolean }>("/api/status").then((s) => setOpen(s.registrationOpen)).catch(() => {});
    void load();
    api("/api/student/state").then(() => setResumable(true)).catch(() => {});
    const t = setInterval(load, 10_000);
    return () => clearInterval(t);
  }, []);

  async function resume(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/student/resume", { code });
      router.push("/play");
    } catch (err) {
      setError((err as ApiError).message);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12">
      <header className="text-center">
        <p className="eyebrow">AI-Powered Product Management Championship</p>
        <h1 className="mt-2 text-5xl font-extrabold sm:text-6xl">{COMPETITION_NAME}</h1>
        <p className="mt-3 text-xl font-semibold text-orange-300">{COMPETITION_TAGLINE}</p>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
          Pick one of seven real-world industries, step in as its Product Management team, and compete across five high-stakes rounds.
        </p>
        <p className="mt-6">
          <span className={`rounded-full border px-3 py-1 text-sm ${open ? "border-emerald-500/50 text-emerald-300" : "border-slate-600 text-slate-400"}`}>
            {open === null ? "Checking registration…" : open ? "Team registration is open" : "Team registration is closed"}
          </span>
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {resumable ? (
            <Link href="/play" className="btn btn-primary px-8 py-3 text-base">Return to your team</Link>
          ) : open ? (
            <Link href="/register" className="btn btn-primary px-8 py-3 text-base">Choose Industry &amp; Register</Link>
          ) : (
            <button className="btn btn-primary px-8 py-3 text-base" disabled>Choose Industry &amp; Register</button>
          )}
        </div>
      </header>

      <section className="mt-10">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">7 Product Challenges</h2>
          <p className="text-xs text-slate-400">Same 5 rounds · Same 100-point rubric · Different industries</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TOPICS.map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl" aria-hidden="true">{t.emoji}</span>
                <div>
                  <h3 className="text-sm font-bold text-white">{t.name}</h3>
                  <p className="text-xs text-slate-400">{t.companyName}</p>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{t.challenge}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card mt-8">
        <h2 className="text-lg font-bold">How the championship works</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-300">
          <li>Teams of 2–3 students pick <strong>one industry</strong> during registration. Your topic locks before Round 1 starts.</li>
          <li>Five rounds (20 / 15 / 20 / 20 / 25 = 100 points): Find the Problem, Understand Users, Build the Solution, Handle the Crisis, and Launch Your Product.</li>
          <li>Every decision needs clear reasoning. There is no single right answer — smart product thinking wins.</li>
          <li>Write in simple English. Spelling, grammar, and fancy jargon are not judged.</li>
          <li>Blind competition: scores stay hidden until the end, when the Overall Top 3 and Industry Winners are revealed.</li>
        </ul>
      </section>

      <form onSubmit={resume} className="card mt-4">
        <label className="label" htmlFor="code">Already registered? Enter your team access code</label>
        <div className="flex gap-2">
          <input id="code" className="input font-mono uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABCD2345" maxLength={12} />
          <button className="btn" disabled={code.trim().length < 8}>Rejoin</button>
        </div>
        {error && <p className="err" role="alert">{error}</p>}
      </form>
    </main>
  );
}
