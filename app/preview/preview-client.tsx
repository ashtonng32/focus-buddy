"use client";

import { useSearchParams } from "next/navigation";
import { BreakScreen, CheckInScreen, FocusScreen, WaitingScreen } from "@/components/screens";
import { NowCard, type NowState } from "@/components/now-card";
import { StartSheet, SwitchSheet } from "@/components/start-sheet";
import { TodayScreen, type TodayView } from "@/components/today-screen";
import type { Board } from "@/lib/server/board/linear";
import { claudeLink, stuckPrompt } from "@/lib/claude-link";

// ?s=<name>: today (idle), timer, timeup, pit, break, checkedout, done, stuck, stuck-co, talk, back, start, switch,
// today-loading, today-empty, today-error, notion, and the full-screen views focus-low|steady|flow, checkin, break-full,
// break-over, waiting.

const noop = () => {};
const noopAsync = async () => true;

const issue = (id: string, title: string, tag: string, o: Partial<Board["today"][number]> = {}) => ({
  id, title, status: "Ready", statusType: "unstarted", project: tag, tag, done: false, completedAt: null, ...o,
});
const today = [
  issue("ASH-102", "Draft the Nimbus onboarding email", "Nimbus"),
  issue("ASH-103", "Fix the cart banner on mobile", "Blue Gold"),
  issue("ASH-104", "Book the dentist", "Personal", { done: true, status: "Done", statusType: "completed", completedAt: "2026-12-10T15:00:00.000Z" }),
];
const coIssue = issue("ASH-101", "Finish the RPAS exemption summary", "SRI", { status: "In Progress", statusType: "started" });
const board: Board = {
  checkedOut: { issue: coIssue, uuid: "u1", commentId: "c1", startedAt: "2026-12-10T16:05:00.000Z", onToday: true },
  today,
  followUps: [issue("ASH-105", "Waiting on the logo files", "Blue Gold", { status: "Blocked" })],
  count: 4, cap: 5, canPull: false, cutoff: "2026-12-10T03:30:00.000Z",
};
const loadPart = async (part: "swap" | "break") =>
  part === "swap" ? [issue("ASH-110", "Review the board copy", "SRI")] : [issue("ASH-120", "Tidy the garage shelf", "Personal")];

const title = coIssue.title;
const minutes = { low: 10, steady: 50, flow: 90 };
const timer = (o: Partial<Extract<NowState, { kind: "timer" }>> = {}): NowState => ({
  kind: "timer", mode: "steady", taskKind: "focus", title, tag: "SRI", firstStep: "Open the draft and fix the first heading.",
  remainingMs: 1_650_000, totalMs: 3_000_000, pitStop: false, canWait: true, canExpand: true, ...o,
});
const NOW: Record<string, NowState> = {
  today: { kind: "idle", quick: false },
  notion: { kind: "idle", quick: true },
  timer: timer(),
  timeup: timer({ remainingMs: 0 }),
  pit: timer({ remainingMs: 0, mode: "flow", pitStop: true }),
  break: { kind: "break", idea: "Read scriptures // spiritual book", note: "", remainingMs: 780_000, over: false },
  checkedout: { kind: "checkedOut", title, tag: "SRI", since: "Checked out 9:05 am · 25 min so far", canSwap: true },
  done: { kind: "done", title, failed: null },
  stuck: { kind: "stuck", title, canWait: true, canSwitch: true, canTimer: false },
  "stuck-co": { kind: "stuck", title, canWait: false, canSwitch: true, canTimer: true },
  talk: { kind: "talk", title, prompt: stuckPrompt(title, "Linear"), claudeHref: claudeLink(title, "Linear"), copied: null },
  back: { kind: "back", title, minutes },
};

function Today({ now, view, sheet }: { now: NowState; view?: TodayView; sheet?: React.ReactNode }) {
  const withCo = now.kind === "timer" || now.kind === "checkedOut" || now.kind === "stuck" || now.kind === "talk" || now.kind === "back";
  const v: TodayView = view ?? { kind: "board", board: withCo ? board : { ...board, checkedOut: null } };
  return (
    <>
      <TodayScreen view={v} busy={false} message={null} nowOverride={Date.parse("2026-12-10T16:30:00.000Z")}
        onAction={noopAsync} onLoadPart={loadPart} onRetry={noop} onSwap={noop}
        nowSlot={<NowCard state={now} busy={false} onAction={noop} />} />
      {sheet}
    </>
  );
}

export function PreviewClient() {
  const s = useSearchParams().get("s") ?? "today";
  switch (s) {
    case "today-loading":
      return <Today now={NOW.today} view={{ kind: "loading" }} />;
    case "today-error":
      return <Today now={NOW.notion} view={{ kind: "error", message: "Linear didn't answer. Try again." }} />;
    case "notion":
      return <Today now={NOW.notion} view={{ kind: "linearOnly" }} />;
    case "today-empty":
      return <Today now={NOW.today} view={{ kind: "board", board: { ...board, checkedOut: null, today: [], followUps: [], count: 0 } }} />;
    case "start":
      return <Today now={NOW.checkedout} sheet={<StartSheet issue={coIssue} minutes={minutes} busy={false} onStart={noop} onClose={noop} />} />;
    case "switch":
      return <Today now={NOW.stuck} sheet={<SwitchSheet issues={today.filter((i) => !i.done)} minutes={20} busy={false} onPick={noop} onClose={noop} />} />;
    case "focus-low":
    case "focus-steady":
    case "focus-flow": {
      const mode = s.replace("focus-", "") as "low" | "steady" | "flow";
      return <FocusScreen mode={mode} kind="focus" title={title} firstStep="Open the draft." remainingMs={1_650_000} totalMs={3_000_000} onDone={noop} onStuck={noop} onStop={noop} onList={noop} />;
    }
    case "checkin":
      return <CheckInScreen pitStop={false} onKeep={noop} onDone={noop} onStuck={noop} onWaiting={noop} onStop={noop} onList={noop} />;
    case "break-full":
      return <BreakScreen idea="Xbox // Switch" note="Set a timer so it doesn't take over." remainingMs={780_000} over={false} onAnother={noop} onBack={noop} onStop={noop} onList={noop} />;
    case "break-over":
      return <BreakScreen idea="" note="" remainingMs={0} over onAnother={noop} onBack={noop} onStop={noop} onList={noop} />;
    case "waiting":
      return <WaitingScreen title={title} busy={false} onSave={noop} onCancel={noop} />;
    default:
      return <Today now={NOW[s] ?? NOW.today} />;
  }
}
