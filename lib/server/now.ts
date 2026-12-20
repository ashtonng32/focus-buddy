// "Now": the phone's timer (Supabase sessions) and the Linear check-out are one thing (Ashton, 2026-12-20).
// Starting a timer on a task checks it out with the timer on its comment; Keep going extends it; Done and Stop check
// it in. Every Linear write here is best-effort: a timer never fails because Linear didn't answer.
import type { Db, Mode } from "@/lib/server/api";
import { tasksAppName } from "@/lib/server/tasks";
import { checkinIf, checkout, extendTimer } from "@/lib/server/board/linear";

const onLinear = () => tasksAppName() === "Linear";

/** A focus or switch block started on a task: check it out with the timer. False when Linear didn't take it. */
export async function linkStart(taskId: string, mode: Mode, minutes: number): Promise<boolean> {
  if (!onLinear()) return true;
  try {
    await checkout(taskId, { mode, minutes });
    return true;
  } catch {
    return false;
  }
}

/** Keep going: the Linear timer follows the block's new end. Only while that task is still the checked-out one. */
export async function linkExtend(taskId: string, minutes: number): Promise<void> {
  if (!onLinear()) return;
  await extendTimer(minutes, taskId).catch(() => {});
}

/**
 * The block ended: check its task in (Ready, or Done), if it is still the checked-out task. Returns true when it
 * did, false when another task is checked out (or nothing), null when Linear failed.
 */
export async function linkEnd(taskId: string, mode: "ready" | "done"): Promise<boolean | null> {
  if (!onLinear()) return false;
  try {
    return await checkinIf(taskId, mode);
  } catch {
    return null;
  }
}

/**
 * After a board write: a running focus or switch block whose task is no longer the checked-out one ends quietly,
 * so its time's-up notification never comes. Breaks are left alone.
 */
export async function stopStaleTimers(db: Db, checkedOutUuid: string | null): Promise<void> {
  const { data } = await db.from("sessions").select("id, kind, notion_task_id").eq("status", "running");
  const stale = (data ?? []).filter((s) => s.kind !== "break" && s.notion_task_id && s.notion_task_id !== checkedOutUuid);
  if (!stale.length) return;
  await db.from("sessions").update({ status: "stopped" }).in("id", stale.map((s) => s.id));
  await db.from("events").insert(stale.map((s) => ({ session_id: s.id, action: "stop" })));
}
