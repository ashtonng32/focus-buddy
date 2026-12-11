"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Board, BoardIssue } from "@/lib/server/board/linear";
import { TodayScreen, type TodayView } from "./today-screen";

const OFFLINE = "Can't connect right now. Check your signal and try again.";

// Thin wrapper: fetches the board, refreshes on focus, and runs actions. The screen itself takes plain props.
export function TodayPage() {
  const router = useRouter();
  const [view, setView] = useState<TodayView>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [focusCapture, setFocusCapture] = useState(false);
  const seq = useRef(0); // a write bumps this so an older read can't overwrite the board it returned
  const busyRef = useRef(false);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const res = await fetch("/api/board", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (mine !== seq.current) return;
      if (data.linearOnly) setView({ kind: "linearOnly" });
      else if (res.ok && data.today) setView({ kind: "board", board: data as Board });
      else setView((v) => (v.kind === "board" ? v : { kind: "error", message: data.error ?? OFFLINE }));
    } catch {
      if (mine === seq.current) setView((v) => (v.kind === "board" ? v : { kind: "error", message: OFFLINE }));
    }
  }, []);

  useEffect(() => {
    // First read happens after mount; later ones when the app comes back to the front.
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

  // ?capture=1 (the Capture shortcut): focus the box, then drop the param.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("capture") !== "1") return;
    url.searchParams.delete("capture");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    const t = setTimeout(() => setFocusCapture(true), 0);
    return () => clearTimeout(t);
  }, []);

  // Notes fade after a few seconds.
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(t);
  }, [message]);

  const onAction = useCallback(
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
          failed = true; // part of it may have saved (e.g. the old check-in): show what Linear has now
          return false;
        }
        if (data.message) setMessage(data.message);
        if (data.board) setView({ kind: "board", board: data.board });
        else load(); // the write worked but the fresh read didn't; read again
        return true;
      } catch {
        setMessage(OFFLINE);
        failed = true;
        return false;
      } finally {
        busyRef.current = false;
        setBusy(false);
        if (failed) load();
      }
    },
    [load],
  );

  const onLoadPart = useCallback(async (part: "swap" | "break"): Promise<BoardIssue[] | null> => {
    try {
      const res = await fetch(`/api/board?part=${part}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      return res.ok && Array.isArray(data.issues) ? data.issues : null;
    } catch {
      return null;
    }
  }, []);

  return (
    <TodayScreen
      view={view}
      busy={busy}
      message={message}
      onAction={onAction}
      onLoadPart={onLoadPart}
      onRetry={() => {
        setView({ kind: "loading" });
        load();
      }}
      onStuck={(id) => router.push(`/?task=${encodeURIComponent(id)}`)}
      focusCapture={focusCapture}
      onCaptureFocused={() => setFocusCapture(false)}
    />
  );
}
