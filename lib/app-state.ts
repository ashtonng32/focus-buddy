"use client";

import { useCallback, useEffect, useState } from "react";

export type Mode = "low" | "steady" | "flow";
export type Kind = "focus" | "break" | "switch";

export type Settings = {
  low: number;
  steady: number;
  flow: number;
  keepGoing: number;
  break: number;
  switch: number;
};

export type Session = {
  id: string;
  kind: Kind;
  mode: Mode | null;
  notionTaskId: string | null;
  taskTitle: string;
  firstStep: string;
  startedAt: number;
  endsAt: number;
  focusTotalMs: number;
};

/** A finished block still waiting on its follow-up (Done -> Next/Break, Stuck -> What do you need?). */
export type LastEnded = {
  id: string;
  status: "done" | "stuck";
  mode: Mode | null;
  notionTaskId: string | null;
  taskTitle: string;
  notionFailed: boolean;
  talking: boolean;
};

/** A stuck task to go back to once the break (or Claude) is over. */
export type Resume = { id: string; mode: Mode | null; notionTaskId: string; taskTitle: string };

export type SuggestedTask = { id: string | null; title: string; firstStep: string };

// Minutes. PRD defaults, used until the server answers.
export const DEFAULTS: Settings = { low: 10, steady: 50, flow: 90, keepGoing: 30, break: 15, switch: 20 };

export type TasksApp = "Notion" | "Linear";

type State = {
  ready: boolean;
  failed: boolean;
  session: Session | null;
  lastEnded: LastEnded | null;
  resume: Resume | null;
  settings: Settings;
  /** Where tasks live, for on-screen copy. */
  tasksApp: TasksApp;
  /** serverNow - Date.now(): add to Date.now() to get server time. */
  offset: number;
};

async function call(path: string, body?: unknown, method = "POST") {
  const res = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json();
}

/** The server owns the timer; this mirrors it and refreshes when the app regains focus. */
export function useAppState() {
  const [state, setState] = useState<State>({
    ready: false,
    failed: false,
    session: null,
    lastEnded: null,
    resume: null,
    settings: DEFAULTS,
    tasksApp: "Notion",
    offset: 0,
  });

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const j = await res.json();
      setState({
        ready: true,
        failed: false,
        session: j.session,
        lastEnded: j.lastEnded,
        resume: j.resume,
        settings: j.settings,
        tasksApp: j.tasksApp === "Linear" ? "Linear" : "Notion",
        offset: j.serverNow - Date.now(),
      });
    } catch {
      setState((s) => ({ ...s, ready: true, failed: true }));
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    const onMessage = (e: MessageEvent) => e.data?.type === "refresh" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener("online", onVisible);
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => {
      clearTimeout(first);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("online", onVisible);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
    };
  }, [refresh]);

  const act = useCallback(
    async <T,>(fn: () => Promise<T>) => {
      try {
        return await fn();
      } finally {
        await refresh();
      }
    },
    [refresh],
  );

  return {
    ...state,
    refresh,
    /** Today tasks in suggestion order for this mode. */
    async today(mode: Mode, exclude: string[] = [], task?: string | null): Promise<SuggestedTask[]> {
      try {
        const pick = task ? `&task=${encodeURIComponent(task)}` : "";
        const j = await call(`/api/today?mode=${mode}&exclude=${exclude.join(",")}${pick}`, undefined, "GET");
        return j.tasks;
      } catch {
        return [];
      }
    },
    /** Fire-and-forget: a suggested task was swapped away before starting. */
    skip: (task: { id: string; title: string }) => {
      call("/api/skip", { taskId: task.id, title: task.title }).catch(() => {});
    },
    start: (b: { kind?: Kind; mode: Mode; taskId?: string | null; fromSessionId?: string }) =>
      act(() => call("/api/session", b)),
    checkin: (action: "keep_going" | "done" | "stuck" | "back") =>
      act(() => call("/api/checkin", { sessionId: state.session?.id, action })),
    resolve: (sessionId: string, action: "talk" | "handled" | "back") => act(() => call("/api/resolve", { sessionId, action })),
    /** Moved it forward but can't finish: Waiting On (off Today, with a comment). */
    waiting: (sessionId: string, note: string) => act(() => call("/api/waiting", { sessionId, note })),
    anotherIdea: () => act(() => call("/api/break", {})),
    stop: () =>
      act(async () => {
        await call("/api/stop");
        // Clear any check-in notification still sitting in the shade.
        try {
          const reg = await navigator.serviceWorker?.ready;
          (await reg?.getNotifications())?.forEach((n) => n.close());
        } catch {}
      }),
    saveSettings: (s: Settings) => act(() => call("/api/settings", s, "PUT")),
  };
}
