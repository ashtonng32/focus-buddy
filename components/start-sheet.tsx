"use client";

import { useEffect, type ReactNode } from "react";
import { Clock, X } from "lucide-react";
import type { Mode } from "@/lib/app-state";
import type { BoardIssue } from "@/lib/server/board/linear";
import { MODES, projectTone } from "./theme";

const padBottom = "pb-[max(1.5rem,env(safe-area-inset-bottom))]";

/** Bottom sheet over Today. Esc or a tap outside closes it. */
export function BottomSheet({ label, title, onClose, children }: { label: string; title: ReactNode; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-[#1b1048]/45" />
      <div
        role="dialog"
        aria-label={label}
        className={`rise relative mx-auto flex max-h-[85dvh] w-full max-w-md flex-col gap-3 rounded-t-[2rem] bg-[#faf8ff] px-5 pt-5 shadow-[0_-14px_30px_-18px_rgba(60,40,140,0.55)] ${padBottom}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">{title}</div>
          <button aria-label="Close" onClick={onClose} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-[#e3dcf8]">
            <X className="size-5 text-[#3d2a91]" />
          </button>
        </div>
        <div className="overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

/** ▶ on a task: how are you feeling? Picking a mode starts its timer on the task (and checks it out). */
export function StartSheet({
  issue,
  minutes,
  busy,
  onStart,
  onNoTimer,
  onClose,
}: {
  issue: Pick<BoardIssue, "id" | "title" | "tag">;
  minutes: Record<Mode, number>;
  busy: boolean;
  onStart: (mode: Mode) => void;
  /** Check out with no timer. Absent when the task is already checked out. */
  onNoTimer?: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet
      label="Start a timer"
      onClose={onClose}
      title={
        <>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8a7fb5]">{issue.tag}</p>
          <p className="font-display mt-1 text-[1.35rem] leading-snug [overflow-wrap:anywhere]">{issue.title}</p>
          <h2 className="font-display mt-3 text-2xl">
            How are you <em>feeling</em>?
          </h2>
        </>
      }
    >
      <div className="flex flex-col gap-2.5 pb-1">
        {(Object.keys(MODES) as Mode[]).map((mode, i) => {
          const m = MODES[mode];
          return (
            <button
              key={mode}
              disabled={busy}
              onClick={() => onStart(mode)}
              style={{ animationDelay: `${i * 50}ms` }}
              className={`rise flex w-full items-center gap-4 rounded-[1.75rem] p-3.5 text-left transition active:scale-[0.98] disabled:opacity-60 ${m.card}`}
            >
              <span className={`flex size-13 shrink-0 items-center justify-center rounded-full ${m.iconBg} ${m.iconFg}`}>
                <m.Icon className="size-6" />
              </span>
              <span className="flex-1">
                <span className="font-display block text-[1.45rem] leading-tight">{m.label}</span>
                <span className="text-sm text-[#6c6290]">{m.hint}</span>
              </span>
              <span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${m.chip}`}>{minutes[mode]} min</span>
            </button>
          );
        })}
        {onNoTimer && (
          <button
            disabled={busy}
            onClick={onNoTimer}
            className="flex min-h-12 items-center justify-center gap-2 rounded-full text-sm font-semibold text-[#6c6290] active:bg-white disabled:opacity-60"
          >
            <Clock className="size-4" /> No timer, just track my time
          </button>
        )}
      </div>
    </BottomSheet>
  );
}

/** Stuck -> Something else for a bit: pick another Today task for a short switch timer. */
export function SwitchSheet({
  issues,
  minutes,
  busy,
  onPick,
  onClose,
}: {
  issues: BoardIssue[];
  minutes: number;
  busy: boolean;
  onPick: (issue: BoardIssue) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet
      label="Something else for a bit"
      onClose={onClose}
      title={
        <>
          <h2 className="font-display text-2xl">
            Something <em>else</em> for a bit
          </h2>
          <p className="mt-1 text-sm text-[#6c6290]">{minutes} minutes. The other one will be waiting.</p>
        </>
      }
    >
      {issues.length === 0 ? (
        <p className="py-4 text-center text-sm text-[#6c6290]">Nothing else open on Today. Try a break instead.</p>
      ) : (
        <ul className="flex flex-col gap-2 pb-1">
          {issues.map((i) => {
            const tone = projectTone(i.tag);
            return (
              <li key={i.id}>
                <button
                  disabled={busy}
                  onClick={() => onPick(i)}
                  className={`flex min-h-14 w-full flex-col items-start rounded-2xl px-4 py-3 text-left transition active:scale-[0.99] disabled:opacity-60 ${
                    tone ? MODES[tone].card : "bg-white ring-1 ring-[#e3dcf8]"
                  }`}
                >
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6c6290]">{i.tag}</span>
                  <span className="font-display text-lg leading-snug">{i.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </BottomSheet>
  );
}
