"use client";

import { useSearchParams } from "next/navigation";
import {
  BackToTaskScreen,
  BreakScreen,
  CheckInScreen,
  DoneScreen,
  FocusScreen,
  StartScreen,
  StuckScreen,
  TalkScreen,
  TaskPreviewScreen,
  WaitingScreen,
} from "@/components/screens";
import { TodayScreen } from "@/components/today-screen";
import type { Board } from "@/lib/server/board/linear";
import { claudeLink, stuckPrompt } from "@/lib/claude-link";

const noop = () => {};

const issue = (id: string, title: string, tag: string, o: Partial<Board["today"][number]> = {}) => ({
  id, title, status: "Ready", statusType: "unstarted", project: tag, tag, done: false, completedAt: null, ...o,
});
const board: Board = {
  checkedOut: { issue: issue("ASH-101", "Finish the RPAS exemption summary", "SRI", { status: "In Progress", statusType: "started" }), commentId: "c1", startedAt: "2026-12-10T16:05:00.000Z", onToday: true },
  today: [
    issue("ASH-102", "Draft the Nimbus onboarding email", "Nimbus"),
    issue("ASH-103", "Fix the cart banner on mobile", "Blue Gold"),
    issue("ASH-104", "Book the dentist", "Personal", { done: true, status: "Done", statusType: "completed", completedAt: "2026-12-10T15:00:00.000Z" }),
  ],
  followUps: [issue("ASH-105", "Waiting on the logo files", "Blue Gold", { status: "Blocked" })],
  count: 4, cap: 5, canPull: false, cutoff: "2026-12-10T03:30:00.000Z",
};
const noopAsync = async () => true;
const loadPart = async (part: "swap" | "break") =>
  part === "swap" ? [issue("ASH-110", "Review the board copy", "SRI")] : [issue("ASH-120", "Tidy the garage shelf", "Personal")];

const task = { id: "1", title: "Getting Shipping Wrapped Up", firstStep: "Print the labels." };

export function PreviewClient() {
  const s = useSearchParams().get("s") ?? "start";
  switch (s) {
    case "today":
    case "today-loading":
    case "today-empty":
    case "today-error":
    case "today-stuck":
    case "today-break": {
      const view =
        s === "today-loading" ? { kind: "loading" as const }
        : s === "today-error" ? { kind: "error" as const, message: "Linear didn't answer. Try again." }
        : { kind: "board" as const, board: s === "today-empty" ? { ...board, checkedOut: null, today: [], followUps: [], count: 0 } : board };
      return (
        <TodayScreen view={view} busy={false} message={null} nowOverride={Date.parse("2026-12-10T16:30:00.000Z")}
          onAction={noopAsync} onLoadPart={loadPart} onRetry={noop} onStuck={noop}
          previewStuckSheet={s === "today-stuck"}
          previewBreakEnd={s === "today-break" ? Date.parse("2026-12-10T16:30:00.000Z") + 12 * 60_000 + 34_000 : undefined} />
      );
    }
    case "task":
      return <TaskPreviewScreen task={task} mode="steady" kind="focus" minutes={50} canSwap busy={false} onStart={noop} onSwap={noop} onBack={noop} />;
    case "switch":
      return <TaskPreviewScreen task={task} mode="low" kind="switch" minutes={20} canSwap busy={false} onStart={noop} onSwap={noop} onBack={noop} />;
    case "focus-low":
    case "focus-steady":
    case "focus-flow": {
      const mode = s.replace("focus-", "") as "low" | "steady" | "flow";
      return <FocusScreen mode={mode} kind="focus" title={task.title} firstStep={task.firstStep} remainingMs={1_650_000} totalMs={3_000_000} onDone={noop} onStuck={noop} onStop={noop} />;
    }
    case "checkin":
      return <CheckInScreen pitStop={false} onKeep={noop} onDone={noop} onStuck={noop} onWaiting={noop} onStop={noop} />;
    case "pit":
      return <CheckInScreen pitStop onKeep={noop} onDone={noop} onStuck={noop} onWaiting={noop} onStop={noop} />;
    case "break":
      return <BreakScreen idea="Read scriptures // spiritual book" note="" remainingMs={780_000} over={false} onAnother={noop} onBack={noop} onStop={noop} />;
    case "break-timer":
      return <BreakScreen idea="Xbox // Switch" note="Set a timer so it doesn't take over." remainingMs={780_000} over={false} onAnother={noop} onBack={noop} onStop={noop} />;
    case "break-over":
      return <BreakScreen idea="" note="" remainingMs={0} over onAnother={noop} onBack={noop} onStop={noop} />;
    case "done":
      return <DoneScreen title={task.title} notionFailed={false} tasksApp="Linear" busy={false} onNext={noop} onBreak={noop} onStop={noop} />;
    case "done-fail":
      return <DoneScreen title={task.title} notionFailed tasksApp="Linear" busy={false} onNext={noop} onBreak={noop} onStop={noop} />;
    case "stuck":
      return <StuckScreen busy={false} onBreak={noop} onSwitch={noop} onTalk={noop} onWaiting={noop} onStop={noop} />;
    case "waiting":
      return <WaitingScreen title={task.title} busy={false} onSave={noop} onCancel={noop} />;
    case "back":
      return <BackToTaskScreen title={task.title} minutes={{ low: 10, steady: 50, flow: 90 }} busy={false} onPick={noop} onElse={noop} onStop={noop} />;
    case "talk":
      return <TalkScreen message={stuckPrompt(task.title, "Linear")} copied={null} claudeHref={claudeLink(task.title, "Linear")} onCopy={noop} onBack={noop} onStop={noop} />;
    default:
      return <StartScreen minutes={{ low: 10, steady: 50, flow: 90 }} busy={false} failed={false} push={null} onPick={noop} />;
  }
}
