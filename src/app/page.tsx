"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/components/client";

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
    <main className="mx-auto max-w-2xl px-4 py-12">
      <header className="text-center">
        <p className="eyebrow">Product Management Championship</p>
        <h1 className="mt-2 text-5xl font-extrabold sm:text-6xl">CampusMate</h1>
        <p className="mt-3 text-lg text-slate-300">Your decisions. Your product. Your competition.</p>
        <p className="mt-6">
          <span className={`rounded-full border px-3 py-1 text-sm ${open ? "border-emerald-500/50 text-emerald-300" : "border-slate-600 text-slate-400"}`}>
            {open === null ? "Checking registration…" : open ? "Team registration is open" : "Team registration is closed"}
          </span>
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {resumable ? (
            <Link href="/play" className="btn btn-primary px-8 py-3 text-base">Return to your team</Link>
          ) : open ? (
            <Link href="/register" className="btn btn-primary px-8 py-3 text-base">Enter Competition</Link>
          ) : (
            <button className="btn btn-primary px-8 py-3 text-base" disabled>Enter Competition</button>
          )}
        </div>
      </header>

      <section className="card mt-10">
        <h2 className="text-lg font-bold">Workshop instructions</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-300">
          <li>Teams of 2–3 students. One team, one submission per round.</li>
          <li>Five rounds of 20 minutes each, started by your instructor.</li>
          <li>Every decision needs an explanation. There is no single right answer: your reasoning is what counts.</li>
          <li>Write in simple English. Spelling and grammar are not judged.</li>
          <li>Scores stay hidden. The top three are announced at the end.</li>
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
