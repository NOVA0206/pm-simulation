import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

// Server-side gate: control room pages are not rendered without an admin session.
export default async function RoomLayout({ children }: { children: React.ReactNode }) {
  if (!(await currentAdmin())) redirect("/admin/login");
  return children;
}
