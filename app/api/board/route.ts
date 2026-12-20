import { NextResponse } from "next/server";
import { authedSession, loadSettings, unauthorized } from "@/lib/server/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { stopStaleTimers } from "@/lib/server/now";
import { tasksAppName } from "@/lib/server/tasks";
import { parseIdentifier } from "@/lib/server/tasks/checkout";
import {
  BoardError, capture, checkin, checkout, done, extendTimer, getBoard, getBreakShelf, getSwapCandidates, hide, pull, swap,
  takeBreak,
} from "@/lib/server/board/linear";

// The Today board for the phone page. GET: the board, or ?part=swap|break for the lazy lists. POST: one action.
// Linear only. Errors are short and calm; the Linear key and Linear's own error text never leave the server.
const SAVE_FAILED = "Linear didn't save that. Try again.";
const LOAD_FAILED = "Linear didn't answer. Try again.";
const noStore = { headers: { "Cache-Control": "no-store" } };

const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status, ...noStore });

export async function GET(req: Request) {
  if (!(await authedSession())) return unauthorized(); // cookie only: the Kindle token cannot write here (0012)
  if (tasksAppName() !== "Linear") return NextResponse.json({ linearOnly: true }, noStore);
  const part = new URL(req.url).searchParams.get("part");
  try {
    if (part === "swap") return NextResponse.json({ issues: await getSwapCandidates() }, noStore);
    if (part === "break") return NextResponse.json({ issues: await getBreakShelf() }, noStore);
    if (part) return fail("Unknown part.", 400);
    return NextResponse.json(await getBoard(), noStore);
  } catch {
    return fail(LOAD_FAILED, 502);
  }
}

type Action = "checkout" | "checkin" | "done" | "hide" | "swap" | "pull" | "capture" | "break" | "extend";
const ACTIONS: Action[] = ["checkout", "checkin", "done", "hide", "swap", "pull", "capture", "break", "extend"];
const MAX_BODY = 2000;
const MAX_TITLE = 200;

const bad = (m = "That request wasn't valid.") => new BoardError(m, 400);

/** Reads the identifier field `key`; it must be a team ASH identifier. */
function ident(body: Record<string, unknown>, key: string): string {
  const v = typeof body[key] === "string" ? parseIdentifier(body[key] as string) : null;
  if (!v) throw bad();
  return v;
}

async function run(body: Record<string, unknown>): Promise<string | void> {
  const action = body.action as Action;
  switch (action) {
    case "checkout": // no timer: a timer starts through /api/session, which checks out too
      await checkout(ident(body, "id"));
      return;
    case "extend": {
      // Keep going on a timer started elsewhere (the Mac board): Ashton's Keep going length.
      const s = await loadSettings(createAdminClient());
      await extendTimer(Number(s.keepgoing_min) || 30);
      return;
    }
    case "checkin": {
      if (body.mode !== "ready" && body.mode !== "done") throw bad();
      return checkin(body.mode);
    }
    case "done":
      return done(ident(body, "id"));
    case "hide":
      return hide(ident(body, "id"));
    case "swap":
      return swap(ident(body, "id"), ident(body, "newId"));
    case "pull":
      return pull();
    case "capture": {
      // One line: newlines and control characters become spaces.
      const title = typeof body.title === "string" ? body.title.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim() : "";
      if (!title) throw bad("Write something to capture.");
      if (title.length > MAX_TITLE) throw bad(`Keep it under ${MAX_TITLE} characters.`);
      return capture(title);
    }
    case "break":
      await takeBreak(ident(body, "id"));
      return;
  }
}

export async function POST(req: Request) {
  if (!(await authedSession())) return unauthorized(); // cookie only: the Kindle token cannot write here (0012)
  if (tasksAppName() !== "Linear") return NextResponse.json({ linearOnly: true }, { status: 409, ...noStore });
  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return fail("That request wasn't valid.", 400);
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail("That request wasn't valid.", 400);
    body = parsed as Record<string, unknown>;
  } catch {
    return fail("That request wasn't valid.", 400);
  }
  if (typeof body.action !== "string" || !ACTIONS.includes(body.action as Action)) return fail("That request wasn't valid.", 400);
  try {
    const message = await run(body);
    // The write cleared the cache, so this reads Linear fresh. If only the read fails, the write still happened.
    const board = await getBoard().catch(() => null);
    // A phone timer on a task that is no longer checked out ends quietly (no time's-up notification).
    if (board) await stopStaleTimers(createAdminClient(), board.checkedOut?.uuid ?? null).catch(() => {});
    return NextResponse.json({ ok: true, ...(message ? { message } : {}), board }, noStore);
  } catch (e) {
    if (e instanceof BoardError) return fail(e.message, e.status);
    return fail(SAVE_FAILED, 502);
  }
}
