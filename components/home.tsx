"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PushSetup } from "@/components/push-setup";
import { NowCard, type NowAction, type NowState } from "@/components/now-card";
import { BreakScreen, CheckInScreen, FocusScreen, WaitingScreen } from "@/components/screens";
import { StartSheet, SwitchSheet } from "@/components/start-sheet";
import { SwapSheet, TodayScreen, type TodayView } from "@/components/today-screen";
import { useBackStack } from "@/lib/back-stack";
import { claudeLink, copyPrompt, stuckPrompt } from "@/lib/claude-link";
import { useAppState, type Mode } from "@/lib/app-state";
import type { Board, BoardIssue } from "@/lib/server/board/linear";
import { formatClock } from "@/lib/server/board/rules";

// Focus Buddy's one screen. The timer (server sessions, /api/state) and the Today board (Linear, /api/board) used to
// be two apps; here they are one loop: pick a task, pick how you feel, the Now card runs the timer, Done checks it in.
// Starting a timer checks the task out on the server, so both boards and the Kindle see the same "Now".

const OFFLINE = "Can't connect right now. Check your signal and try again.";
const NEXT_TASK = { id: "", title: "Your next task", tag: "Up next" };

type StartTarget = { issue: Pick<BoardIssue, "id" | "title" | "tag">; checkedOut: boolean; onToday: boolean };

/** Ticks every second while a clock is on screen, else every 30 s. 0 until mounted. */
function useNow(fast: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, fast ? 1000 : 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [fast]);
  return now;
}

const sinceText = (startedAt: string, now: number) => {
  const start = new Date(startedAt);
  const m = Math.max(0, Math.round((now - start.getTime()) / 60000));
  const dur = m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
  return `Checked out ${formatClock(start)} · ${dur} so far`;
};

export function Home() {
  const app = useAppState();
  const { session, lastEnded, resume, settings } = app;
  const [view, setView] = useState<TodayView>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [focusCapture, setFocusCapture] = useState(false);
  const [startFor, setStartFor] = useState<StartTarget | null>(null);
  const [swapFrom, setSwapFrom] = useState<string | null>(null);
  const [switching, setSwitching] = useState<{ mode: Mode; fromSessionId?: string } | null>(null);
  const [stuckLocal, setStuckLocal] = useState(false); // stuck on a check-out with no phone timer
  const [celebrate, setCelebrate] = useState<string | null>(null); // Done without a phone timer
  const [waitingFor, setWaitingFor] = useState<{ id: string; title: string } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null); // full-screen focus view for this session
  const [copied, setCopied] = useState<boolean | null>(null);
  const seq = useRef(0); // a write bumps this so an older read can't overwrite the board it returned
  const busyRef = useRef(false);
  const requested = useRef<string | null>(null); // ?task=ASH-123: open the start sheet for it once the board is in

  const board = view.kind === "board" ? view.board : null;
  const co = board?.checkedOut ?? null;
  const now = useNow(Boolean(session || co?.timer));

  /* ---------------- Board reads and writes ---------------- */

  const load = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const res = await fetch("/api/board", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (mine !== seq.current) return;
      if (data.linearOnly) setView({ kind: "linearOnly" });
      else if (res.ok && data.today) {
        const b = data as Board;
        setView({ kind: "board", board: b });
        const want = requested.current;
        if (want) {
          requested.current = null;
          const hit = b.checkedOut?.issue.id === want ? b.checkedOut.issue : b.today.find((i) => i.id === want && !i.done);
          if (hit) setStartFor({ issue: hit, checkedOut: b.checkedOut?.issue.id === want, onToday: true });
        }
      } else setView((v) => (v.kind === "board" ? v : { kind: "error", message: data.error ?? OFFLINE }));
    } catch {
      if (mine === seq.current) setView((v) => (v.kind === "board" ? v : { kind: "error", message: OFFLINE }));
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const again = () => {
      if (document.visibilityState === "visible" && !busyRef.current) load();
    };
    document.addEventListener("visibilitychange", again);
    window.addEventListener("focus", again);
    return () => {
      clearTimeout(first);
      document.removeEventListener("visibilitychange", again);
      window.removeEventListener("focus", again);
    };
  }, [load]);

  // ?capture=1 (the Capture shortcut) focuses the box; ?task=ASH-123 opens the start sheet. Both are dropped from the URL.
  useEffect(() => {
    const url = new URL(window.location.href);
    const capture = url.searchParams.get("capture") === "1";
    const task = url.searchParams.get("task");
    if (!capture && !task) return;
    if (task) requested.current = task.trim().toUpperCase().slice(0, 20);
    url.searchParams.delete("capture");
    url.searchParams.delete("task");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    if (!capture) return;
    const t = setTimeout(() => setFocusCapture(true), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(t);
  }, [message]);

  const { refresh } = app;
  /** One POST /api/board action. Resolves true when it worked. */
  const boardAct = useCallback(
    async (body: Record<string, unknown>) => {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusy(true);
      seq.current++;
      let failed = false;
      try {
        const res = await fetch("/api/board", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (data.linearOnly) {
          setView({ kind: "linearOnly" });
          return false;
        }
        if (!res.ok || data.error) {
          setMessage(data.error ?? OFFLINE);
          failed = true; // part of it may have saved: show what Linear has now
          return false;
        }
        if (data.message) setMessage(data.message);
        if (data.board) setView({ kind: "board", board: data.board });
        else load();
        return true;
      } catch {
        setMessage(OFFLINE);
        failed = true;
        return false;
      } finally {
        busyRef.current = false;
        setBusy(false);
        if (failed) load();
        refresh(); // a board write can end a phone timer on another task
      }
    },
    [load, refresh],
  );

  const loadPart = useCallback(async (part: "swap" | "break"): Promise<BoardIssue[] | null> => {
    try {
      const res = await fetch(`/api/board?part=${part}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      return res.ok && Array.isArray(data.issues) ? data.issues : null;
    } catch {
      return null;
    }
  }, []);

  /** Runs a timer action (app state refreshes itself), then reads the board: the check-out may have moved. */
  async function run<T>(fn: () => Promise<T>): Promise<T | undefined> {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    seq.current++;
    try {
      return await fn();
    } catch {
      setMessage(OFFLINE);
    } finally {
      busyRef.current = false;
      setBusy(false);
      load();
    }
  }

  async function begin(b: Parameters<typeof app.start>[0]) {
    const r = await run(() => app.start(b));
    if (r?.linearFailed) setMessage("Timer's on. Linear didn't save the check-out this time.");
    if (r) {
      setStartFor(null);
      setSwitching(null);
      setStuckLocal(false);
      setCelebrate(null);
    }
  }

  /* ---------------- What the Now card shows ---------------- */

  const serverNow = now + app.offset;
  const pending = lastEnded ?? null;
  let state: NowState;
  if (session?.kind === "break") {
    const left = session.endsAt - serverNow;
    state = { kind: "break", idea: session.taskTitle, note: session.firstStep, remainingMs: left, over: left <= 0 };
  } else if (session) {
    const mode: Mode = session.mode ?? "steady";
    const same = co && co.uuid === session.notionTaskId;
    state = {
      kind: "timer",
      mode,
      taskKind: session.kind === "switch" ? "switch" : "focus",
      title: session.taskTitle,
      tag: same ? co.issue.tag : null,
      firstStep: session.firstStep || null,
      remainingMs: session.endsAt - serverNow,
      totalMs: session.endsAt - session.startedAt,
      pitStop: mode === "flow" && session.focusTotalMs + (session.endsAt - session.startedAt) >= 90 * 60_000,
      canWait: Boolean(session.notionTaskId),
      canExpand: true,
    };
  } else if (pending?.status === "done" || celebrate) {
    const failed = pending?.notionFailed ? `${app.tasksApp} didn't save that. Mark it done there when you get a sec.` : null;
    state = { kind: "done", title: pending?.taskTitle ?? celebrate ?? "", failed };
  } else if (pending?.talking) {
    state = {
      kind: "talk",
      title: pending.taskTitle,
      prompt: stuckPrompt(pending.taskTitle, app.tasksApp),
      claudeHref: claudeLink(pending.taskTitle, app.tasksApp),
      copied,
    };
  } else if (pending?.status === "stuck") {
    state = { kind: "stuck", title: pending.taskTitle, canWait: Boolean(pending.notionTaskId), canSwitch: Boolean(board) };
  } else if (stuckLocal && co) {
    state = { kind: "stuck", title: co.issue.title, canWait: false, canSwitch: true };
  } else if (resume) {
    state = { kind: "back", title: resume.taskTitle, minutes: { low: settings.low, steady: settings.steady, flow: settings.flow } };
  } else if (co?.timer) {
    // A timer started on the Mac board: same clock, read from the Linear comment.
    const mode: Mode = co.timer.mode ?? "steady";
    state = {
      kind: "timer",
      mode,
      taskKind: "focus",
      title: co.issue.title,
      tag: co.issue.tag,
      firstStep: null,
      remainingMs: Date.parse(co.timer.endsAt) - now,
      totalMs: co.timer.minutes * 60_000,
      pitStop: false,
      canWait: false,
      canExpand: false,
    };
  } else if (co) {
    state = { kind: "checkedOut", title: co.issue.title, tag: co.issue.tag, since: sinceText(co.startedAt, now), canSwap: co.onToday };
  } else {
    state = { kind: "idle", quick: view.kind === "linearOnly" || view.kind === "error" };
  }

  const mode: Mode = session?.mode ?? pending?.mode ?? "steady";
  const stuckTitle = pending?.taskTitle ?? co?.issue.title ?? "";

  async function onNow(a: NowAction) {
    if (typeof a === "object") {
      if (resume) await begin({ kind: "focus", mode: a.resume, taskId: resume.notionTaskId, fromSessionId: resume.id });
      return;
    }
    switch (a) {
      case "done":
        if (session) await run(() => app.checkin("done"));
        else if (co) {
          const title = co.issue.title;
          if (await boardAct({ action: "checkin", mode: "done" })) setCelebrate(title);
        }
        return;
      case "stuck":
        if (session) await run(() => app.checkin("stuck"));
        else setStuckLocal(true);
        return;
      case "keep":
        if (session) await run(() => app.checkin("keep_going"));
        else await boardAct({ action: "extend" });
        return;
      case "stop":
        setStuckLocal(false);
        setCelebrate(null);
        // The server's Stop checks the timer's task back in. With no phone timer, check in from the board.
        if (session || pending || resume) await run(() => app.stop());
        else if (co) await boardAct({ action: "checkin", mode: "ready" });
        return;
      case "expand":
        if (session) setExpandedId(session.id);
        return;
      case "another":
        await run(() => app.anotherIdea());
        return;
      case "backFromBreak":
        await run(() => app.checkin("back"));
        return;
      case "next":
        setCelebrate(null);
        if (pending) await run(() => app.resolve(pending.id, "handled"));
        return;
      case "break":
        await begin({ kind: "break", mode, fromSessionId: pending?.id });
        return;
      case "switch":
        setSwitching({ mode, fromSessionId: pending?.id });
        return;
      case "talk":
        copyPrompt(stuckTitle, app.tasksApp); // inside the tap, so the browser allows it
        if (pending) await run(() => app.resolve(pending.id, "talk"));
        setStuckLocal(false);
        window.location.href = claudeLink(stuckTitle, app.tasksApp);
        return;
      case "copy":
        setCopied(await copyPrompt(stuckTitle, app.tasksApp));
        return;
      case "talkBack":
        setCopied(null);
        if (pending) await run(() => app.resolve(pending.id, "back"));
        return;
      case "waiting":
        if (session) setWaitingFor({ id: session.id, title: session.taskTitle });
        else if (pending) setWaitingFor({ id: pending.id, title: pending.taskTitle });
        return;
      case "swap":
        if (co) setSwapFrom(co.issue.id);
        return;
      case "timer":
        if (co) setStartFor({ issue: co.issue, checkedOut: true, onToday: co.onToday });
        return;
      case "quick":
        setStartFor({ issue: NEXT_TASK, checkedOut: false, onToday: false });
        return;
      case "else":
        if (resume) await run(() => app.resolve(resume.id, "handled"));
        return;
      case "cancelStuck":
        setStuckLocal(false);
        // Back to the stuck task: it is still checked out, so this offers a fresh timer on it.
        if (pending) await run(() => app.resolve(pending.id, "back"));
        return;
    }
  }

  async function startTimer(target: StartTarget, m: Mode) {
    let taskId: string | null = target.issue.id || null;
    if (!taskId) taskId = (await app.today(m))[0]?.id ?? null; // no Today list: the next suggested task
    await begin({ kind: "focus", mode: m, taskId, fromSessionId: pending?.id ?? resume?.id });
  }

  async function startNoTimer(target: StartTarget) {
    if (pending) await run(() => app.resolve(pending.id, "handled"));
    // A task from the break shelf is checked out without the Today label.
    const ok = await boardAct({ action: target.onToday ? "checkout" : "break", id: target.issue.id });
    if (ok) {
      setStartFor(null);
      setStuckLocal(false);
      setCelebrate(null);
    }
  }

  /* ---------------- Back swipe ---------------- */

  const expanded = Boolean(session && expandedId === session.id);
  useBackStack({
    overlay: Boolean(startFor || swapFrom || switching || expanded),
    hold: Boolean(session || pending || waitingFor),
    onOverlayBack: () => {
      setStartFor(null);
      setSwapFrom(null);
      setSwitching(null);
      setExpandedId(null);
    },
  });

  /* ---------------- Full-screen moments ---------------- */

  if (waitingFor) {
    return (
      <WaitingScreen
        title={waitingFor.title}
        busy={busy}
        onSave={async (note) => {
          await run(() => app.waiting(waitingFor.id, note));
          setWaitingFor(null);
        }}
        onCancel={() => setWaitingFor(null)}
      />
    );
  }

  if (expanded && session && now > 0) {
    const toList = () => setExpandedId(null);
    const left = session.endsAt - serverNow;
    if (session.kind === "break") {
      return (
        <BreakScreen
          idea={session.taskTitle}
          note={session.firstStep}
          remainingMs={left}
          over={left <= 0}
          onAnother={() => onNow("another")}
          onBack={() => onNow("backFromBreak")}
          onStop={() => onNow("stop")}
          onList={toList}
        />
      );
    }
    if (left <= 0) {
      return (
        <CheckInScreen
          pitStop={state.kind === "timer" && state.pitStop}
          onKeep={() => onNow("keep")}
          onDone={() => onNow("done")}
          onStuck={() => onNow("stuck")}
          onWaiting={session.notionTaskId ? () => onNow("waiting") : undefined}
          onStop={() => onNow("stop")}
          onList={toList}
        />
      );
    }
    return (
      <FocusScreen
        mode={session.mode ?? "steady"}
        kind={session.kind === "switch" ? "switch" : "focus"}
        title={session.taskTitle}
        firstStep={session.firstStep}
        remainingMs={left}
        totalMs={session.endsAt - session.startedAt}
        onDone={() => onNow("done")}
        onStuck={() => onNow("stuck")}
        onStop={() => onNow("stop")}
        onList={toList}
      />
    );
  }

  /* ---------------- Today ---------------- */

  const ready = app.ready && now > 0;
  const minutes = { low: settings.low, steady: settings.steady, flow: settings.flow };
  return (
    <>
      <TodayScreen
        view={view}
        busy={busy}
        message={message ?? (app.failed && app.ready ? OFFLINE : null)}
        onAction={boardAct}
        onLoadPart={loadPart}
        onRetry={() => {
          setView({ kind: "loading" });
          load();
        }}
        nowSlot={
          ready ? (
            <NowCard state={state} busy={busy} onAction={onNow} />
          ) : (
            <div className="h-40 animate-pulse rounded-[2rem] bg-[#ddd3ff]" aria-hidden="true" />
          )
        }
        onStart={(issue) => setStartFor({ issue, checkedOut: false, onToday: board?.today.some((i) => i.id === issue.id) ?? false })}
        onSwap={setSwapFrom}
        focusCapture={focusCapture}
        onCaptureFocused={() => setFocusCapture(false)}
        footer={<PushSetup />}
      />

      {startFor && (
        <StartSheet
          issue={startFor.issue}
          minutes={minutes}
          busy={busy}
          onStart={(m) => startTimer(startFor, m)}
          onNoTimer={startFor.checkedOut || !startFor.issue.id ? undefined : () => startNoTimer(startFor)}
          onClose={() => setStartFor(null)}
        />
      )}
      {swapFrom && (
        <SwapSheet fromId={swapFrom} busy={busy} onLoadPart={loadPart} onAction={boardAct} onClose={() => setSwapFrom(null)} />
      )}
      {switching && (
        <SwitchSheet
          issues={(board?.today ?? []).filter((i) => !i.done && i.id !== co?.issue.id)}
          minutes={settings.switch}
          busy={busy}
          onPick={(i) => begin({ kind: "switch", mode: switching.mode, taskId: i.id, fromSessionId: switching.fromSessionId })}
          onClose={() => setSwitching(null)}
        />
      )}
    </>
  );
}
