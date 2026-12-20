// The timer (Supabase sessions) and the Linear check-out are separate (decision 0013): check a task out to work on it,
// start a timer when stuck. They meet in one place: finishing the task. Done on a timer for the checked-out task checks
// it in (Done, with the time comment), and Moved it forward checks it in as Ready. Best-effort: a timer never fails
// because Linear didn't answer.
import { tasksAppName } from "@/lib/server/tasks";
import { checkinIf } from "@/lib/server/board/linear";

/**
 * Check the task in if it is the checked-out one. True when it did, false when another task (or nothing) is
 * checked out, null when Linear failed.
 */
export async function linkEnd(taskId: string, mode: "ready" | "done"): Promise<boolean | null> {
  if (tasksAppName() !== "Linear") return false;
  try {
    return await checkinIf(taskId, mode);
  } catch {
    return null;
  }
}
