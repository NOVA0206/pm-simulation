"use client";

import { CheckCircle2, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/components/client";
import { TOPICS, type TopicId } from "@/lib/content";

export default function Register() {
  const router = useRouter();
  const [topic, setTopic] = useState<TopicId | null>(null);
  const [teamName, setTeamName] = useState("");
  const [members, setMembers] = useState(["", "", ""]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [allowSolo, setAllowSolo] = useState(false);

  useEffect(() => {
    api<{ allowSolo: boolean }>("/api/status").then((s) => setAllowSolo(s.allowSolo)).catch(() => {});
  }, []);

  const selectedScenario = TOPICS.find((t) => t.id === topic) ?? null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!topic) {
      setError("Please select one of the 7 industries first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("/api/student/register", { teamName, topic, members });
      router.push("/play");
    } catch (err) {
      setError((err as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/" className="text-sm text-slate-400 hover:text-slate-200">← Back</Link>
      <header className="mt-3">
        <p className="eyebrow">Step 1 of 2 · Product Wars 2026</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Choose your product challenge</h1>
        <p className="mt-1 text-sm text-slate-300">
          Your team will become the Product Management team for one of these seven industries. Choose carefully!
        </p>
      </header>

      <form onSubmit={submit} className="mt-6 space-y-6">
        <section>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label="Choose your industry">
            {TOPICS.map((t) => {
              const active = topic === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTopic(t.id)}
                  className={`relative cursor-pointer rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-orange-400 bg-orange-500/10 shadow-[0_0_24px_rgba(249,115,22,0.18)]"
                      : "border-slate-700/70 bg-slate-900/70 hover:border-slate-500"
                  }`}
                >
                  {active && <CheckCircle2 className="absolute right-3 top-3 h-5 w-5 text-orange-400" />}
                  <span className="text-3xl" aria-hidden="true">{t.emoji}</span>
                  <h2 className="mt-2 text-base font-bold text-white">{t.name}</h2>
                  <p className="text-xs font-medium text-sky-300">{t.companyName} · {t.companyTagline}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{t.challenge}</p>
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-400">
            <Lock className="h-3.5 w-3.5 text-amber-400" />
            One industry per team. Your selection locks upon registration and cannot be switched once Round 1 starts.
          </p>
        </section>

        <section className="card mx-auto max-w-lg space-y-4">
          <div>
            <p className="eyebrow">Step 2 of 2</p>
            <h2 className="text-xl font-bold">Register your team</h2>
            {selectedScenario ? (
              <p className="mt-1 text-xs text-emerald-300">
                Selected challenge: {selectedScenario.emoji} <strong>{selectedScenario.name}</strong> ({selectedScenario.companyName})
              </p>
            ) : (
              <p className="mt-1 text-xs text-amber-300">Select an industry card above to unlock registration.</p>
            )}
          </div>
          <div>
            <label className="label" htmlFor="team">Team name</label>
            <input id="team" className="input" required minLength={2} maxLength={40} value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="e.g. Product Ninjas" />
          </div>
          {members.map((m, i) => {
            const optional = i === 2 || (i === 1 && allowSolo);
            return (
              <div key={i}>
                <label className="label" htmlFor={`m${i}`}>
                  Student {i + 1} name {optional && <span className="font-normal text-slate-500">(optional)</span>}
                </label>
                <input
                  id={`m${i}`}
                  className="input"
                  required={!optional}
                  maxLength={60}
                  value={m}
                  onChange={(e) => setMembers(members.map((x, j) => (j === i ? e.target.value : x)))}
                />
              </div>
            );
          })}
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn btn-primary w-full py-3 text-base" disabled={busy || !topic}>
            {busy ? "Registering…" : selectedScenario ? `Lock in ${selectedScenario.shortName} & Register` : "Select an industry first"}
          </button>
        </section>
      </form>
    </main>
  );
}
