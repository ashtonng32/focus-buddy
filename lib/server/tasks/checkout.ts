// Pure helpers for the checked-out task (decisions 0003 and 0004). No runtime imports, so node --test can load them.
import type { Task } from "./types";

/** An In Progress issue as the Linear provider reads it. */
export type CheckoutCandidate<T> = { updatedAt: string; issue: T };

/** The most recently updated candidate, or null when none. Unreadable dates sort last. */
export function pickNewest<T>(candidates: CheckoutCandidate<T>[]): T | null {
  let best: CheckoutCandidate<T> | null = null;
  let bestAt = -Infinity;
  for (const c of candidates) {
    const at = Date.parse(c.updatedAt);
    const score = Number.isNaN(at) ? -Infinity : at;
    if (best === null || score > bestAt) {
      best = c;
      bestAt = score;
    }
  }
  return best ? best.issue : null;
}

/** Main projects (decision 0001); override with LINEAR_MAIN_PROJECTS (comma-separated). */
export const mainProjects = (env = process.env.LINEAR_MAIN_PROJECTS) =>
  (env ?? "SRI,Nimbus,Blue Gold,Ops Platform,Predictit").split(",").map((p) => p.trim().toLowerCase()).filter(Boolean);

/**
 * Checked out (decision 0003): In Progress and on Today, or In Progress from the Break shelf
 * (a project that isn't main work). A main-project issue In Progress without the Today label is
 * not checked out from the board.
 */
export function isCheckoutCandidate(hasToday: boolean, project: string | null, main = mainProjects()): boolean {
  return hasToday || !main.includes((project ?? "").trim().toLowerCase());
}

/** A Linear identifier such as ASH-123. Anything else is ignored. */
export function parseIdentifier(
  raw: string | null | undefined,
  teamKey = process.env.LINEAR_TEAM_KEY || "ASH",
): string | null {
  const m = (raw ?? "").trim().match(/^([A-Za-z][A-Za-z0-9]{0,9})-(\d{1,9})$/);
  if (!m) return null;
  // Only Ashton's own team: the server key can read other teams, and ?task= must not reach them.
  if (m[1].toUpperCase() !== teamKey.toUpperCase()) return null;
  return `${m[1].toUpperCase()}-${m[2]}`;
}

/** Statuses that mean the issue is finished, so ?task= falls back to the normal suggestion. */
export function isClosedStatus(status: string): boolean {
  return ["done", "canceled", "cancelled", "duplicate"].includes(status.trim().toLowerCase());
}

/**
 * The /api/today list: an explicitly requested task first, then the checked-out task, then the
 * ordered Today list. Each id appears once. `exclude` (the client's own skips) drops the
 * checked-out task from the front but never the requested one.
 */
export function buildTodayList(opts: {
  ordered: Task[];
  checkedOut: Task | null;
  requested: Task | null;
  exclude?: string[];
}): Task[] {
  const exclude = opts.exclude ?? [];
  const front: Task[] = [];
  if (opts.requested) front.push(opts.requested);
  if (opts.checkedOut && !exclude.includes(opts.checkedOut.id)) front.push(opts.checkedOut);
  const seen = new Set<string>();
  return [...front, ...opts.ordered].filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));
}
