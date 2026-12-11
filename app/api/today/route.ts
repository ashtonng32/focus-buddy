import { NextResponse } from "next/server";
import { authedDb, unauthorized } from "@/lib/server/api";
import { getCheckedOut, getTask, getTodayTasks, type Task } from "@/lib/server/tasks";
import { buildTodayList, isClosedStatus, parseIdentifier } from "@/lib/server/tasks/checkout";
import { orderTasks, type Mode } from "@/lib/server/suggest";

// Today tasks, sorted by the suggestion rules for the chosen mode. A requested task (?task=ASH-123) comes
// first, then the checked-out task (never cached), then the rest.
export async function GET(req: Request) {
  const db = await authedDb();
  if (!db) return unauthorized();
  const url = new URL(req.url);
  const mode = (url.searchParams.get("mode") ?? "steady") as Mode;
  const exclude = (url.searchParams.get("exclude") ?? "").split(",").filter(Boolean);
  const identifier = parseIdentifier(url.searchParams.get("task"));
  // Parked tasks stay on Today but are skipped for a work session (the last 3 hours).
  const since = new Date(Date.now() - 3 * 60 * 60_000).toISOString();
  const { data: parked } = await db
    .from("events")
    .select("sessions(notion_task_id)")
    .eq("action", "switch")
    .gte("at", since);
  const skipped = [...exclude];
  for (const row of (parked ?? []) as unknown as { sessions: { notion_task_id: string | null } | null }[]) {
    const id = row.sessions?.notion_task_id;
    if (id) skipped.push(id);
  }
  try {
    // The extra lookups never break the list: if they fail, the normal Today list still works.
    const [today, checkedOut, requested] = await Promise.all([
      getTodayTasks(),
      getCheckedOut().catch((): Task | null => null),
      identifier
        ? getTask(identifier).then((t) => (t && !isClosedStatus(t.status) ? t : null)).catch((): Task | null => null)
        : Promise.resolve(null),
    ]);
    const tasks = buildTodayList({
      ordered: orderTasks(today, mode, skipped),
      checkedOut,
      requested,
      exclude, // the checked-out task ignores the 3-hour parking, but not the client's own skips
    });
    return NextResponse.json({
      tasks: tasks.map((t) => ({ id: t.id, title: t.title, firstStep: t.firstStep })),
    });
  } catch {
    // Task app unreachable: the app falls back to a generic block.
    return NextResponse.json({ tasks: [], notionDown: true });
  }
}
