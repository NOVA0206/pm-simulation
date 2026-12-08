"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Clock } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export class ApiError extends Error {
  constructor(message: string, public status: number, public fields?: Record<string, string>) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new ApiError("Connection problem. Check your internet and try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "Request failed.", res.status, data.fields);
  return data as T;
}

let realtime: SupabaseClient | null = null;

function onPing(callback: () => void): () => void {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return () => {};
  realtime ??= createClient(url, key, { auth: { persistSession: false } });
  const channel = realtime.channel("campusmate").on("broadcast", { event: "ping" }, callback).subscribe();
  return () => void realtime?.removeChannel(channel);
}

/** Keeps a server resource fresh: Realtime pings for speed, polling as the safety net. */
export function useLive<T extends { serverNow: string }>(url: string, intervalMs: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const offset = useRef(0);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const next = await api<T>(url);
      if (mine !== latest.current) return; // a newer request is already on its way
      offset.current = Date.parse(next.serverNow) - Date.now();
      setData(next);
      setError(null);
    } catch (e) {
      if (mine === latest.current) setError(e as ApiError);
    }
  }, [url]);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => document.visibilityState === "visible" && void refresh(), intervalMs);
    let pending: ReturnType<typeof setTimeout> | null = null;
    // Random delay so 140 phones do not all refetch in the same instant.
    const unsubscribe = onPing(() => {
      pending ??= setTimeout(() => {
        pending = null;
        void refresh();
      }, Math.random() * 1500);
    });
    const wake = () => void refresh();
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearInterval(timer);
      if (pending) clearTimeout(pending);
      unsubscribe();
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [refresh, intervalMs]);

  return { data, error, refresh, offset };
}

export function Timer({ endsAt, remaining, paused, offset, big }: {
  endsAt: string | null;
  remaining: number | null;
  paused?: boolean;
  offset: React.RefObject<number>;
  big?: boolean;
}) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 500);
    return () => clearInterval(t);
  }, []);
  const seconds = paused
    ? (remaining ?? 0)
    : endsAt
      ? Math.max(0, Math.ceil((Date.parse(endsAt) - Date.now() - offset.current) / 1000))
      : null;
  if (seconds === null) return null;
  const text = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const color = paused ? "border-amber-500/50 text-amber-300" : seconds <= 120 ? "border-rose-500/60 text-rose-300" : "border-sky-500/40 text-sky-200";
  return (
    <span role="timer" className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono font-bold ${big ? "text-3xl" : "text-lg"} ${color}`}>
      <Clock className={big ? "h-7 w-7" : "h-4 w-4"} />
      {paused ? `Paused ${text}` : text}
    </span>
  );
}

/** A button that needs a second click, without blocking browser dialogs. */
export function ConfirmButton({ children, onConfirm, className = "btn", disabled, confirmText = "Click again to confirm" }: {
  children: React.ReactNode;
  onConfirm: () => void;
  className?: string;
  disabled?: boolean;
  confirmText?: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      disabled={disabled}
      className={`${className} ${armed ? "ring-2 ring-amber-400" : ""}`}
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
    >
      {armed ? confirmText : children}
    </button>
  );
}
