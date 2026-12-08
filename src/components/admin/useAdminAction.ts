"use client";

import { useState } from "react";
import { api, ApiError } from "../client";

/** Runs an admin POST, surfaces its error and refreshes the view. */
export function useAdminAction(refresh: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  async function run(url: string, body: unknown): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      await api(url, body);
      await refresh();
      return true;
    } catch (e) {
      setError(e as ApiError);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error };
}
