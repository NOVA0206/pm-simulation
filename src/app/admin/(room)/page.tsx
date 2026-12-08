"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, useLive } from "@/components/client";
import { Controls } from "@/components/admin/Controls";
import { Leaderboard, TeamsTable } from "@/components/admin/Tables";
import { useAdminAction } from "@/components/admin/useAdminAction";
import type { AdminDashboard } from "@/lib/types";

const TABS = ["Control", "Teams", "Leaderboard"] as const;

export default function ControlRoom() {
  const { data, error, refresh, offset } = useLive<AdminDashboard>("/api/admin/dashboard", 5000);
  const { run, busy, error: actionError } = useAdminAction(refresh);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Control");

  useEffect(() => {
    if (error?.status === 401) window.location.assign("/admin/login");
  }, [error]);

  if (!data) return <main className="p-10 text-center text-slate-400">{error ? error.message : "Loading…"}</main>;

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Private</p>
          <h1 className="text-2xl font-bold">Admin Control Room</h1>
        </div>
        <nav className="flex flex-wrap gap-2">
          {TABS.map((t) => <button key={t} className={`btn ${t === tab ? "btn-primary" : ""}`} onClick={() => setTab(t)}>{t}</button>)}
          <Link className="btn" href="/admin/finale">Finale</Link>
          <button className="btn" onClick={() => api("/api/admin/logout", {}).then(() => window.location.assign("/admin/login"))}>Sign out</button>
        </nav>
      </header>
      {error && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200" role="status">Connection lost. Showing the last data and retrying. Round timers keep running on the server.</p>}
      {actionError && <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200" role="alert">{actionError.message}</p>}
      {tab === "Control" && <Controls data={data} run={run} busy={busy} offset={offset} />}
      {tab === "Teams" && <TeamsTable data={data} />}
      {tab === "Leaderboard" && <Leaderboard data={data} />}
    </main>
  );
}
