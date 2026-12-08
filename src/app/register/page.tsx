"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/components/client";

export default function Register() {
  const router = useRouter();
  const [teamName, setTeamName] = useState("");
  const [members, setMembers] = useState(["", "", ""]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [allowSolo, setAllowSolo] = useState(false);

  useEffect(() => {
    api<{ allowSolo: boolean }>("/api/status").then((s) => setAllowSolo(s.allowSolo)).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/student/register", { teamName, members });
      router.push("/play");
    } catch (err) {
      setError((err as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <Link href="/" className="text-sm text-slate-400 hover:text-slate-200">← Back</Link>
      <h1 className="mt-3 text-3xl font-bold">Register your team</h1>
      <form onSubmit={submit} className="card mt-5 space-y-4">
        <div>
          <label className="label" htmlFor="team">Team name</label>
          <input id="team" className="input" required minLength={2} maxLength={40} value={teamName} onChange={(e) => setTeamName(e.target.value)} />
        </div>
        {members.map((m, i) => {
          const optional = i === 2 || (i === 1 && allowSolo);
          return (
            <div key={i}>
              <label className="label" htmlFor={`m${i}`}>
                Student {i + 1} name {optional && <span className="font-normal text-slate-500">(optional)</span>}
              </label>
              <input id={`m${i}`} className="input" required={!optional} maxLength={60} value={m} onChange={(e) => setMembers(members.map((x, j) => (j === i ? e.target.value : x)))} />
            </div>
          );
        })}
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn btn-primary w-full py-3" disabled={busy}>{busy ? "Registering…" : "Register team"}</button>
      </form>
    </main>
  );
}
