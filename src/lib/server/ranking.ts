// Pure ranking rules. Used only by admin routes.
export interface Rankable {
  name: string;
  r1: number | null;
  r2: number | null;
  r4: number | null;
  r5: number | null;
  total: number;
  finalSubmittedAt: string | null;
}

export function compareTeams(a: Rankable, b: Rankable): number {
  const n = (v: number | null) => v ?? 0;
  const time = (v: string | null) => (v ? Date.parse(v) : Number.MAX_SAFE_INTEGER);
  return (
    b.total - a.total ||
    n(b.r5) - n(a.r5) ||
    n(b.r1) + n(b.r2) - (n(a.r1) + n(a.r2)) ||
    n(b.r4) - n(a.r4) ||
    time(a.finalSubmittedAt) - time(b.finalSubmittedAt) ||
    a.name.localeCompare(b.name)
  );
}

/** CSV cell, neutralising spreadsheet formulas typed as team or member names. */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
