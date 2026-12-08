import { after } from "next/server";
import { nudgeQueue } from "@/lib/server/eval/worker";
import { adminRoute } from "@/lib/server/http";
import { loadDashboard } from "@/lib/server/views";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const GET = adminRoute(async () => {
  after(nudgeQueue);
  return loadDashboard();
});
