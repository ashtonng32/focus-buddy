// Pure rules for the Today board (decisions 0003, 0006, 0008). No runtime imports, so node --test can load it.
// Mirrors the Mac board artifact in board/index.html; change both together (IMPROVEMENTS I5).

export const CAP = 5;
export const TIMEZONE = "America/Denver";
/** The 8:30 pm check-in: Done issues count toward the cap from the last one. */
export const DAY_END = { hour: 20, minute: 30 };
export const FOLLOW_STATUSES = ["Blocked", "In Review"];
/** Card tag per project; others show their own name. */
export const TAGS: Record<string, string> = { "Ops Platform": "SRI + Nimbus" };

/** What the rules need to know about an issue. */
export type RuleIssue = {
  status: string;
  /** Linear state type: backlog, unstarted, started, completed, canceled. */
  statusType: string;
  completedAt: string | null;
  project: string | null;
};

const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

/* ---------------- Classification ---------------- */

export const isDone = (i: Pick<RuleIssue, "status" | "statusType">) => i.statusType === "completed" || i.status === "Done";
export const isFollowUp = (i: Pick<RuleIssue, "status">) => FOLLOW_STATUSES.includes(i.status);
export const isMain = (project: string | null, main: string[]) => main.map(norm).includes(norm(project));
export const projectTag = (project: string | null) => (project ? (TAGS[project] ?? project) : "No project");

/**
 * Today-labelled issue -> where it shows. Follow-ups (Blocked, In Review) never count toward the cap. Done issues
 * count only when finished since the last 8:30 pm. Anything else closed (canceled, old Done) is ignored.
 */
export function classify(i: RuleIssue, cutoff: Date): "counted" | "followUp" | "ignore" {
  if (isFollowUp(i)) return "followUp";
  if (isDone(i)) return i.completedAt && Date.parse(i.completedAt) >= cutoff.getTime() ? "counted" : "ignore";
  if (i.statusType === "canceled") return "ignore";
  return "counted";
}

export function splitToday<T extends RuleIssue>(issues: T[], cutoff: Date): { counted: T[]; followUps: T[] } {
  const counted: T[] = [];
  const followUps: T[] = [];
  for (const i of issues) {
    const c = classify(i, cutoff);
    if (c === "counted") counted.push(i);
    else if (c === "followUp") followUps.push(i);
  }
  return { counted, followUps };
}

/* ---------------- Counts ---------------- */

/** Pull one more is offered only when there is at least one counted issue and all are Done. */
export const allDone = (counted: RuleIssue[]) => counted.length >= 1 && counted.every(isDone);
export const canPull = allDone;
/** Adding to Today is allowed below the cap. (Pull one more is exempt: it needs allDone instead.) */
export const canAdd = (count: number, cap = CAP) => count < cap;
export const countText = (count: number, cap = CAP) => `${count} of ${cap}` + (count > cap ? ` · ${count - cap} over` : "");

/* ---------------- Denver time (the server runs in UTC) ---------------- */

function zoned(d: Date, tz: string) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(d)) if (p.type !== "literal") o[p.type] = Number(p.value);
  o.hour %= 24;
  return o as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

const offsetMs = (d: Date, tz: string) => {
  const p = zoned(d, tz);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(d.getTime() / 1000) * 1000;
};

/** The instant at which the wall clock in tz reads y-m-d h:mi. Two passes cover a DST change on that day. */
export function zonedToUtc(y: number, m: number, d: number, h: number, mi: number, tz = TIMEZONE): Date {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let t = guess - offsetMs(new Date(guess), tz);
  t = guess - offsetMs(new Date(t), tz);
  return new Date(t);
}

/** The most recent 8:30 pm Denver at or before `now`. */
export function lastDayEnd(now: Date = new Date(), tz = TIMEZONE): Date {
  const p = zoned(now, tz);
  const today = zonedToUtc(p.year, p.month, p.day, DAY_END.hour, DAY_END.minute, tz);
  if (today.getTime() <= now.getTime()) return today;
  const prev = new Date(Date.UTC(p.year, p.month - 1, p.day - 1)); // calendar arithmetic only
  return zonedToUtc(prev.getUTCFullYear(), prev.getUTCMonth() + 1, prev.getUTCDate(), DAY_END.hour, DAY_END.minute, tz);
}

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "9:05 am", Denver time. */
export function formatClock(d: Date, tz = TIMEZONE): string {
  const p = zoned(d, tz);
  return `${p.hour % 12 || 12}:${String(p.minute).padStart(2, "0")} ${p.hour < 12 ? "am" : "pm"}`;
}

/** "Dec 14 9:05 am", Denver time. */
export function formatStamp(d: Date, tz = TIMEZONE): string {
  const p = zoned(d, tz);
  return `${MON[p.month - 1]} ${p.day} ${formatClock(d, tz)}`;
}

/* ---------------- Check-out comments (decision 0003) ---------------- */

export const minutesBetween = (start: Date, end: Date) => Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));


/* ---------------- Timers ride on the check-out comment ----------------
 * Starting a timer is checking out (Ashton, 2026-12-20). The timer's length goes on the open comment, counted from the
 * check-out time, so both boards and the phone read the same clock: "Checked out Dec 14 9:05 am · Steady timer, 50 min".
 * Keep going rewrites the length. No timer: the comment has no tail. */

export type TimerMode = "low" | "steady" | "flow";
export type Timer = { mode: TimerMode | null; minutes: number };
const MODE_WORD: Record<TimerMode, string> = { low: "Low", steady: "Steady", flow: "Flow" };
export const MAX_TIMER_MIN = 24 * 60;

const timerTail = (t: Timer | null | undefined) =>
  t ? ` · ${t.mode ? `${MODE_WORD[t.mode]} timer` : "Timer"}, ${Math.round(t.minutes)} min` : "";

/** The open comment, with the timer's length from check-out when there is one. */
export const checkoutComment = (at: Date, timer?: Timer | null) => `Checked out ${formatStamp(at)}${timerTail(timer)}`;

/** The timer on an open check-out comment, or null (no timer, a closed comment, or not a check-out comment). */
export function parseTimer(body: string | null | undefined): Timer | null {
  const t = (body ?? "").trim();
  if (!/^checked out\b/i.test(t) || /checked in/i.test(t)) return null;
  const m = t.match(/·\s*(?:(low|steady|flow)\s+)?timer,\s*(\d{1,4})\s*min\b/i);
  if (!m) return null;
  const minutes = Number(m[2]);
  if (!(minutes > 0) || minutes > MAX_TIMER_MIN) return null;
  return { mode: m[1] ? (m[1].toLowerCase() as TimerMode) : null, minutes };
}

/** When the timer runs out: check-out time plus its length. */
export const timerEnds = (startedAt: Date, t: Timer) => new Date(startedAt.getTime() + t.minutes * 60_000);

/**
 * A timer that runs out `more` minutes from now, as a length from check-out. Used to start a timer on a task that is
 * already checked out, and for Keep going.
 */
export function timerFromNow(startedAt: Date, now: Date, more: number, mode: TimerMode | null): Timer {
  const minutes = Math.min(MAX_TIMER_MIN, minutesBetween(startedAt, now) + Math.max(1, Math.round(more)));
  return { mode, minutes };
}

export const checkinComment = (start: Date, end: Date) =>
  `Checked out ${formatClock(start)} – checked in ${formatClock(end)} (${minutesBetween(start, end)} min)`;

export type ParsedCheckout = {
  /** Open = starts with "Checked out" and has no "checked in". */
  open: boolean;
  /** Minutes after midnight as written in the comment (12 or 24 hour), or null. */
  startMinutes: number | null;
  endMinutes: number | null;
  mins: number | null;
  /** "Dec 14" style date from the open form, or null. */
  date: { month: number; day: number } | null;
};

const toMinutes = (h: string, m: string, ap?: string) => {
  let hh = Number(h);
  if (ap) hh = (hh % 12) + (ap.toLowerCase() === "pm" ? 12 : 0);
  return hh * 60 + Number(m);
};

/** Reads a check-out comment, new 12-hour or old 24-hour. Returns null when it is not a check-out comment. */
export function parseCheckoutComment(body: string | null | undefined): ParsedCheckout | null {
  const t = (body ?? "").trim();
  if (!/^checked out\b/i.test(t)) return null;
  const times = [...t.matchAll(/(\d{1,2}):(\d{2})\s*([ap]m)?/gi)].map((m) => toMinutes(m[1], m[2], m[3]));
  const date = t.match(/^checked out\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})\b/i);
  const month = date ? MON.findIndex((m) => m.toLowerCase() === date[1].toLowerCase()) : -1;
  const mins = t.match(/\((\d+)\s*min\)/i);
  const open = !/checked in/i.test(t);
  return {
    open,
    startMinutes: times[0] ?? null,
    endMinutes: open ? null : (times[1] ?? null),
    mins: mins ? Number(mins[1]) : null,
    date: date && month >= 0 ? { month: month + 1, day: Number(date[2]) } : null,
  };
}

export type Comment = { id: string; body: string; createdAt: string };

/**
 * The issue's newest check-out comment, if it is still open; else null. As the Mac board: an older open comment
 * under a newer checked-in one (a double check-out from two devices) does not count.
 */
export function openCheckoutComment(comments: Comment[]): Comment | null {
  const newest = comments
    .filter((c) => c && c.id && !Number.isNaN(Date.parse(c.createdAt)) && parseCheckoutComment(c.body))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  return newest && parseCheckoutComment(newest.body)?.open ? newest : null;
}

/** The checked-out issue: the one whose open comment is newest. Several is a mistake; the newest wins. */
export function pickCheckedOut<T extends { startedAt: Date | string }>(found: T[]): T | null {
  let best: T | null = null;
  let bestAt = -Infinity;
  for (const f of found) {
    const at = new Date(f.startedAt).getTime();
    if (Number.isNaN(at)) continue;
    if (best === null || at > bestAt) {
      best = f;
      bestAt = at;
    }
  }
  return best;
}

/* ---------------- Sweep (decision 0008) ---------------- */

/** Done issues finished before the last 8:30 pm: their Today label can go. */
export function staleDone<T extends { completedAt: string | null }>(done: T[], cutoff: Date): T[] {
  return done.filter((i) => i.completedAt && Date.parse(i.completedAt) < cutoff.getTime());
}
