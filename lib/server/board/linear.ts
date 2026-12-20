// Today board on Linear (phone page): reads and writes for /api/board. Rules live in ./rules.ts; this file only talks
// to Linear. The key stays server-side. Label writes use issueAddLabel / issueRemoveLabel, never a full label list.
// One Linear call for the board, plus one for the swap list or the break shelf when asked.
import { clearTodayCache, isHiddenProject, linearProvider, linearRequest, requireEnv } from "@/lib/server/tasks/linear";
import { isCheckoutCandidate, mainProjects } from "@/lib/server/tasks/checkout";
import {
  CAP, canPull, checkinComment, checkoutComment, isMain, lastDayEnd, openCheckoutComment, pickCheckedOut, projectTag,
  splitToday, staleDone, isDone, parseTimer, timerEnds, timerFromNow, type Comment, type Timer, type TimerMode,
} from "./rules";

/* ---------------- Public shapes ---------------- */

export type BoardIssue = {
  /** Linear identifier, e.g. "ASH-123". */
  id: string;
  title: string;
  status: string;
  /** backlog, unstarted, started, completed or canceled. */
  statusType: string;
  project: string | null;
  /** Card tag: the project name, "SRI + Nimbus" for Ops Platform, "No project" when empty. */
  tag: string;
  done: boolean;
  completedAt: string | null;
};

export type Board = {
  /** The issue with an open check-out comment (newest if several), or null. */
  checkedOut: {
    issue: BoardIssue;
    /** Linear's own id, to match the phone's running timer. */
    uuid: string;
    commentId: string;
    startedAt: string;
    onToday: boolean;
    /** The timer on the check-out comment, if one was started (from the phone, the Mac board or the Kindle). */
    timer: { mode: TimerMode | null; minutes: number; endsAt: string } | null;
  } | null;
  /** Counted Today issues except the checked-out one: open first, then Done since the last 8:30 pm. */
  today: BoardIssue[];
  /** Today issues in Blocked or In Review. They don't count toward the cap. */
  followUps: BoardIssue[];
  /** Counted issues, including the checked-out one. */
  count: number;
  cap: number;
  /** Pull one more is allowed: at least one counted issue and every one Done. */
  canPull: boolean;
  /** ISO time of the last 8:30 pm Denver: Done issues count from here. */
  cutoff: string;
};

/** A calm message safe to show. Anything that is not a BoardError is mapped to a generic one by the route. */
export class BoardError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/* ---------------- Linear plumbing ---------------- */

const STATE_DEFAULTS = {
  inProgress: "aaa03b78-40c9-468e-a50f-bd0de00be880",
  ready: "420f7fb2-9bda-48d2-98ec-776a790390dd",
  backlog: "a23d3f4e-6d63-461a-ba12-a763f0280778",
  done: "9d1375e3-c02c-444e-a16b-494f7f7b5d58",
} as const;
// Blocked 411cac64-fb1a-410f-902d-6dfc18d8e39f and In Review 5c652701-51c1-4680-97cf-9b639dd4979b are never set here.
const STATE = {
  inProgress: () => process.env.LINEAR_IN_PROGRESS_STATE_ID || STATE_DEFAULTS.inProgress,
  ready: () => process.env.LINEAR_READY_STATE_ID || STATE_DEFAULTS.ready,
  backlog: () => process.env.LINEAR_BACKLOG_STATE_ID || STATE_DEFAULTS.backlog,
};

const req = <T>(query: string, variables: Record<string, unknown> = {}) => linearRequest(query, variables) as Promise<T>;
const team = () => requireEnv("LINEAR_TEAM_ID");
const todayLabel = () => requireEnv("LINEAR_TODAY_LABEL_ID");
const main = () => mainProjects();

type Node = {
  id: string;
  identifier: string;
  title: string;
  state: { id: string; name: string; type: string };
  project: { name: string } | null;
  completedAt: string | null;
  labels?: { nodes: { id: string }[] };
  comments?: { nodes: Comment[] };
};

const FIELDS = `id identifier title state { id name type } project { name } completedAt`;
const unhidden = (n: Node) => !isHiddenProject(n.project?.name);
const hasToday = (n: Node) => (n.labels?.nodes ?? []).some((l) => l.id === todayLabel());

function toIssue(n: Node): BoardIssue {
  const project = n.project?.name ?? null;
  return {
    id: n.identifier,
    title: n.title.trim() || "Untitled",
    status: n.state.name,
    statusType: n.state.type,
    project,
    tag: projectTag(project),
    done: isDone({ status: n.state.name, statusType: n.state.type }),
    completedAt: n.completedAt,
  };
}

const mine = () => ({ team: { id: { eq: team() } }, assignee: { isMe: { eq: true } } });

/* ---------------- Reads ---------------- */

type Snapshot = { board: Board; checkedOutUuid: string | null };

/** The whole board in one Linear request: open Today, Done since the cut-off, and In Progress with comments. */
async function readSnapshot(now = new Date()): Promise<Snapshot> {
  const cutoff = lastDayEnd(now);
  const data = await req<{ open: { nodes: Node[] }; done: { nodes: Node[] }; prog: { nodes: Node[] } }>(
    `query Board($open: IssueFilter, $done: IssueFilter, $prog: IssueFilter) {
      open: issues(filter: $open, first: 100) { nodes { ${FIELDS} } }
      done: issues(filter: $done, first: 100) { nodes { ${FIELDS} } }
      prog: issues(filter: $prog, first: 25, orderBy: updatedAt) {
        nodes { ${FIELDS} labels { nodes { id } } comments(first: 50, orderBy: createdAt) { nodes { id body createdAt } } }
      }
    }`,
    {
      open: { ...mine(), labels: { id: { eq: todayLabel() } }, state: { type: { in: ["backlog", "unstarted", "started"] } } },
      done: { ...mine(), labels: { id: { eq: todayLabel() } }, state: { type: { eq: "completed" } }, completedAt: { gte: cutoff.toISOString() } },
      prog: { ...mine(), state: { id: { eq: STATE.inProgress() } } },
    },
  );

  const seen = new Set<string>();
  const labelled = [...data.open.nodes, ...data.done.nodes]
    .filter((n) => unhidden(n) && !seen.has(n.id) && seen.add(n.id))
    .map(toIssue);
  const { counted, followUps } = splitToday(labelled, cutoff);

  // Checked out = In Progress, mine, newest comment an open check-out (0011), as the Mac board: no Today-label or
  // hidden-project filter, so an issue checked out elsewhere is still found and checked in before the next one.
  const found = data.prog.nodes
    .slice(0, 10)
    .flatMap((n) => {
      const c = openCheckoutComment(n.comments?.nodes ?? []);
      return c ? [{ node: n, commentId: c.id, startedAt: c.createdAt, timer: parseTimer(c.body) }] : [];
    });
  const co = pickCheckedOut(found);

  const coId = co?.node.identifier;
  const sorted = counted.filter((i) => i.id !== coId).sort((a, b) => Number(a.done) - Number(b.done)); // open first, stable
  return {
    checkedOutUuid: co?.node.id ?? null,
    board: {
      checkedOut: co
        ? {
            issue: toIssue(co.node),
            uuid: co.node.id,
            commentId: co.commentId,
            startedAt: new Date(co.startedAt).toISOString(),
            onToday: hasToday(co.node),
            timer: co.timer
              ? { ...co.timer, endsAt: timerEnds(new Date(co.startedAt), co.timer).toISOString() }
              : null,
          }
        : null,
      today: sorted,
      followUps,
      count: counted.length,
      cap: CAP,
      canPull: canPull(counted),
      cutoff: cutoff.toISOString(),
    },
  };
}

// 10-second cache for GET. A write bumps `version`, which also stops a read that started earlier from refilling it.
const CACHE_MS = 10_000;
let version = 0;
let cache: { at: number; snap: Snapshot } | null = null;
const invalidate = () => {
  version++;
  cache = null;
  clearTodayCache(); // /api/today keeps its own 60-second Today list
};

export async function getBoard(): Promise<Board> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.snap.board;
  const v = version;
  const snap = await readSnapshot();
  if (v === version) cache = { at: Date.now(), snap };
  return snap.board;
}

/** Ready issues assigned to me in the current cycle. */
async function readyInCycle(): Promise<Node[]> {
  const data = await req<{ issues: { nodes: Node[] } }>(
    `query Ready($filter: IssueFilter) { issues(filter: $filter, first: 100) { nodes { ${FIELDS} labels { nodes { id } } } } }`,
    { filter: { ...mine(), state: { id: { eq: STATE.ready() } }, cycle: { isActive: { eq: true } } } },
  );
  return data.issues.nodes;
}

/** Swap and Pull one more: Ready, current cycle, main projects, no Today label, assigned to me. */
async function swapNodes(): Promise<Node[]> {
  return (await readyInCycle()).filter((n) => unhidden(n) && isMain(n.project?.name ?? null, main()) && !hasToday(n));
}

export async function getSwapCandidates(): Promise<BoardIssue[]> {
  return (await swapNodes()).slice(0, 20).map(toIssue);
}

/** Break shelf: Ready issues in projects that aren't main, without the Today label. */
export async function getBreakShelf(): Promise<BoardIssue[]> {
  const data = await req<{ issues: { nodes: Node[] } }>(
    `query Shelf($filter: IssueFilter) { issues(filter: $filter, first: 100) { nodes { ${FIELDS} labels { nodes { id } } } } }`,
    { filter: { ...mine(), state: { id: { eq: STATE.ready() } } } },
  );
  return data.issues.nodes
    .filter((n) => n.project && unhidden(n) && !isMain(n.project.name, main()) && !hasToday(n))
    .slice(0, 15)
    .map(toIssue);
}

/* ---------------- Write helpers ---------------- */

type Resolved = {
  uuid: string;
  id: string;
  stateId: string;
  stateType: string;
  project: string | null;
  onToday: boolean;
};

const NOT_FOUND = () => new BoardError("Couldn't find that issue.", 404);

/** Identifier (ASH-123) to the issue's uuid and current state. Only team ASH is reachable. */
async function resolve(identifier: string): Promise<Resolved> {
  const data = await req<{ issue: (Node & { team: { id: string } }) | null }>(
    `query One($id: String!) { issue(id: $id) { ${FIELDS} team { id } labels { nodes { id } } } }`,
    { id: identifier },
  ).catch(() => null); // an unknown identifier is an error from Linear; report it as not found
  const n = data?.issue;
  if (!n || n.team.id !== team() || isHiddenProject(n.project?.name)) throw NOT_FOUND();
  return {
    uuid: n.id,
    id: n.identifier,
    stateId: n.state.id,
    stateType: n.state.type,
    project: n.project?.name ?? null,
    onToday: hasToday(n),
  };
}

const closed = (r: Resolved) => r.stateType === "completed" || r.stateType === "canceled";

async function mutate(query: string, variables: Record<string, unknown>) {
  const data = await req<Record<string, { success?: boolean }>>(query, variables);
  if (Object.values(data).some((v) => v && v.success === false)) throw new Error("Linear refused the write");
}

/** Idempotent writes (state, label) get one retry. Comment creation does not: a repeat would double it. */
async function twice(fn: () => Promise<void>) {
  try {
    await fn();
  } catch {
    await fn();
  }
}

const setState = (uuid: string, stateId: string) =>
  twice(() =>
    mutate(`mutation($id: String!, $input: IssueUpdateInput!) { issueUpdate(id: $id, input: $input) { success } }`, {
      id: uuid,
      input: { stateId },
    }),
  );
const addLabel = (uuid: string) =>
  twice(() =>
    mutate(`mutation($id: String!, $labelId: String!) { issueAddLabel(id: $id, labelId: $labelId) { success } }`, {
      id: uuid,
      labelId: todayLabel(),
    }),
  );
const removeLabel = (uuid: string) =>
  twice(() =>
    mutate(`mutation($id: String!, $labelId: String!) { issueRemoveLabel(id: $id, labelId: $labelId) { success } }`, {
      id: uuid,
      labelId: todayLabel(),
    }),
  );
const createComment = (uuid: string, body: string) =>
  mutate(`mutation($input: CommentCreateInput!) { commentCreate(input: $input) { success } }`, { input: { issueId: uuid, body } });
const updateComment = (id: string, body: string) =>
  twice(() => mutate(`mutation($id: String!, $input: CommentUpdateInput!) { commentUpdate(id: $id, input: $input) { success } }`, { id, input: { body } }));

/** Marks Done through the shared provider, so open sub-issues close too. */
async function markDone(uuid: string) {
  if (!(await linearProvider.markDone(uuid))) throw new Error("Done did not save");
}

/** Decision 0008: a Done clears the Today label from Done issues finished before the last 8:30 pm. Never fails the Done. */
async function sweepStale() {
  try {
    const cutoff = lastDayEnd();
    const data = await req<{ issues: { nodes: (Node & { completedAt: string | null })[] } }>(
      `query Stale($filter: IssueFilter) { issues(filter: $filter, first: 100) { nodes { id completedAt } } }`,
      { filter: { ...mine(), labels: { id: { eq: todayLabel() } }, state: { type: { eq: "completed" } } } },
    );
    await Promise.allSettled(staleDone(data.issues.nodes, cutoff).map((n) => removeLabel(n.id)));
  } catch {
    /* the sweep is housekeeping */
  }
}

// Writes run one at a time in this server instance, so a double tap can't check out twice or double a comment.
let queue: Promise<unknown> = Promise.resolve();

/** Runs a write: queued behind any other write, and clears the caches before and after. Returns an optional message. */
function write<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    invalidate();
    try {
      return await fn();
    } finally {
      invalidate();
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

type CheckedOut = { uuid: string; id: string; commentId: string; startedAt: Date; timer: Timer | null };

async function currentCheckout(): Promise<CheckedOut | null> {
  const { board, checkedOutUuid } = await readSnapshot(); // always fresh
  const co = board.checkedOut;
  return co && checkedOutUuid
    ? { uuid: checkedOutUuid, id: co.issue.id, commentId: co.commentId, startedAt: new Date(co.startedAt), timer: co.timer }
    : null;
}

async function checkinOf(co: CheckedOut, mode: "ready" | "done") {
  if (mode === "done") await markDone(co.uuid);
  else await setState(co.uuid, STATE.ready());
  await updateComment(co.commentId, checkinComment(co.startedAt, new Date()));
  if (mode === "done") await sweepStale();
}

/** Checks the issue out (checking in any other first). With `timer`, it runs out `timer.minutes` from now. */
async function checkoutOf(r: Resolved, timer?: Timer) {
  const co = await currentCheckout();
  if (co?.id === r.id) {
    // Already on it: starting a timer only rewrites the comment's length, so the time already spent still counts.
    if (timer) await updateComment(co.commentId, checkoutComment(co.startedAt, timerFromNow(co.startedAt, new Date(), timer.minutes, timer.mode)));
    return;
  }
  if (co) await checkinOf(co, "ready"); // one at a time
  await setState(r.uuid, STATE.inProgress());
  await createComment(r.uuid, checkoutComment(new Date(), timer ?? null));
}

/* ---------------- Writes ---------------- */

/**
 * Start on an issue: check it out, with a timer or without. The issue must be on Today, or off the main projects.
 * Returns Linear's id for the issue, so the phone's timer can point at it.
 */
export const checkout = (id: string, timer?: Timer) =>
  write(async () => {
    const r = await resolve(id);
    if (closed(r)) throw new BoardError("That one is already finished.");
    if (!isCheckoutCandidate(r.onToday, r.project, main())) throw new BoardError("Put it on Today first.");
    await checkoutOf(r, timer);
    return r.uuid;
  });

/** Keep going: the checked-out task's timer runs out `minutes` from now. With `onlyUuid`, only if that is the task. */
export const extendTimer = (minutes: number, onlyUuid?: string) =>
  write(async () => {
    const co = await currentCheckout();
    if (!co) throw new BoardError("Nothing is checked out.", 409);
    if (onlyUuid && co.uuid !== onlyUuid) return;
    await updateComment(co.commentId, checkoutComment(co.startedAt, timerFromNow(co.startedAt, new Date(), minutes, co.timer?.mode ?? null)));
  });

/** Checks in the issue only if it is the checked-out one (a timer ending). True when it did. */
export const checkinIf = (uuid: string, mode: "ready" | "done") =>
  write(async () => {
    const co = await currentCheckout();
    if (co?.uuid !== uuid) return false;
    await checkinOf(co, mode);
    return true;
  });

/** Checks in whatever is checked out: Ready, or Done (sub-issues close too). */
export const checkin = (mode: "ready" | "done") =>
  write(async () => {
    const co = await currentCheckout();
    if (!co) throw new BoardError("Nothing is checked out.", 409);
    await checkinOf(co, mode);
  });

export const done = (id: string) =>
  write(async () => {
    const r = await resolve(id);
    const co = await currentCheckout();
    if (co?.id === r.id) return checkinOf(co, "done");
    if (closed(r)) throw new BoardError("That one is already finished.");
    await markDone(r.uuid);
    await sweepStale();
  });

/** Hide: removes the Today label and nothing else. */
export const hide = (id: string) =>
  write(async () => {
    const r = await resolve(id);
    if (r.onToday) await removeLabel(r.uuid);
  });

/** Swap a Today issue for a Ready one from the current cycle's main projects. The old one goes back to Ready. */
export const swap = (oldId: string, newId: string) =>
  write(async () => {
    const [o, n] = [await resolve(oldId), await resolve(newId)];
    if (o.id === n.id) throw new BoardError("Pick a different issue.");
    if (!o.onToday) throw new BoardError("Only a Today issue can be swapped."); // else the count would grow
    if (n.stateId !== STATE.ready() || !isMain(n.project, main()) || n.onToday) throw new BoardError("That one can't be swapped in.");
    const co = await currentCheckout();
    if (co?.id === o.id) await checkinOf(co, "ready");
    else if (o.stateId === STATE.inProgress()) await setState(o.uuid, STATE.ready());
    if (o.onToday) await removeLabel(o.uuid);
    await addLabel(n.uuid); // one out, one in: the count never grows
  });

/** Pull one more: only when every counted issue is Done. Exempt from the cap. Returns a message. */
export const pull = () =>
  write(async () => {
    const { board } = await readSnapshot();
    if (!board.canPull) throw new BoardError("Pull one more comes after everything on Today is done.", 409);
    const pick = (await swapNodes())[0];
    if (!pick) return "No Ready issue left in this cycle's main projects.";
    await addLabel(pick.id);
    return `Added ${pick.identifier}.`;
  });

let viewerId: string | null = null;

/** Quick capture: a Backlog issue in team ASH, assigned to me, no project or label. */
export const capture = (title: string) =>
  write(async () => {
    viewerId ??= (await req<{ viewer: { id: string } }>(`query { viewer { id } }`)).viewer.id;
    const data = await req<{ issueCreate: { success: boolean } }>(
      `mutation($input: IssueCreateInput!) { issueCreate(input: $input) { success } }`,
      { input: { teamId: team(), title, assigneeId: viewerId, stateId: STATE.backlog() } },
    );
    if (!data.issueCreate.success) throw new Error("Capture did not save");
    return "Captured to Backlog.";
  });

/** Break shelf: check out an issue from a non-main project, without the Today label. */
export const takeBreak = (id: string) =>
  write(async () => {
    const r = await resolve(id);
    if (closed(r)) throw new BoardError("That one is already finished.");
    if (!r.project || isMain(r.project, main())) throw new BoardError("That one isn't on the break shelf.");
    await checkoutOf(r);
    return r.uuid;
  });

