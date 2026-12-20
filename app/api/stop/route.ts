import { NextResponse } from "next/server";
import { authedDb, unauthorized } from "@/lib/server/api";
import { linkEnd } from "@/lib/server/now";

// End any session from anywhere; a stopped session is never notified.
export async function POST() {
  const db = await authedDb();
  if (!db) return unauthorized();
  // Stop checks the task back in (Ready, with its time): the running block's, a stuck one's, or one to go back to.
  const { data: open } = await db
    .from("sessions")
    .select("notion_task_id")
    .not("notion_task_id", "is", null)
    .or("status.eq.running,and(status.eq.stuck,handled_at.is.null),resume_pending.eq.true");
  for (const id of new Set((open ?? []).map((s) => s.notion_task_id as string))) {
    if (await linkEnd(id, "ready")) break; // only one task is ever checked out
  }
  const { data } = await db.from("sessions").update({ status: "stopped" }).eq("status", "running").select("id");
  if (data?.length) {
    await db.from("events").insert(data.map((s) => ({ session_id: s.id, action: "stop" })));
  }
  // Stop also ends a pending follow-up (Done -> Next/Break, Stuck -> What do you need?).
  await db
    .from("sessions")
    .update({ handled_at: new Date().toISOString() })
    .is("handled_at", null)
    .in("status", ["done", "stuck"]);
  await db.from("sessions").update({ resume_pending: false }).eq("resume_pending", true);
  return NextResponse.json({ ok: true });
}
