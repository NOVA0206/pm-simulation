import { adminRoute } from "@/lib/server/http";
import { csvCell } from "@/lib/server/ranking";
import { loadDashboard } from "@/lib/server/views";

export const dynamic = "force-dynamic";

export const GET = adminRoute(async () => {
  const { teams } = await loadDashboard();
  const header = ["Rank", "Team", "Members", "Round 1", "Round 2", "Round 3", "Round 4", "Round 5", "Presentation (in R5)", "Total", "Unfinished evaluations"];
  const rows = teams.map((t) => [
    t.rank,
    t.name,
    t.members.join("; "),
    ...t.rounds.map((r) => r.score),
    t.presentation,
    t.total,
    t.rounds.filter((r) => r.submitted && r.job !== "evaluated").length,
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="campusmate-results.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
