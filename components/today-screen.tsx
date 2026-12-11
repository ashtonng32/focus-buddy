"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Check, ChevronDown, Coffee, Flag, MessageCircle, Plus, Timer, X } from "lucide-react";
import type { Board, BoardIssue } from "@/lib/server/board/linear";
import { countText, formatClock } from "@/lib/server/board/rules";
import { BREAK_MS, EXTEND_MS, breakState, chime, countdownText, loadBreak, primeAudio, saveBreak, type BreakState } from "@/lib/break-timer";
import { copyTalkPrompt, talkLink } from "@/lib/claude-link";
import { Landscape } from "./art";
import { Pill } from "./pill";
import { Input } from "./ui/input";
import { MODES, projectTone } from "./theme";

// The phone Today page. Pure screen: the board comes in as props and every change goes out through onAction, so the
// design preview can render it with mock data. Linear text is only ever rendered as React text.

export type TodayView =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "linearOnly" }
  | { kind: "board"; board: Board };

export type TodayProps = {
  view: TodayView;
  /** An action is running: every button is disabled until it finishes. */
  busy: boolean;
  /** Calm one-line note from the last action. */
  message: string | null;
  /** Runs a POST /api/board action; resolves true when it worked. */
  onAction: (body: Record<string, unknown>) => Promise<boolean>;
  /** Loads the swap list or the break shelf; null when it failed. */
  onLoadPart: (part: "swap" | "break") => Promise<BoardIssue[] | null>;
  onRetry: () => void;
  onStuck: (id: string) => void;
  /** Focus the capture box (from the Capture shortcut), then call onCaptureFocused. */
  focusCapture?: boolean;
  onCaptureFocused?: () => void;
  /** Preview only: fixed clock. */
  nowOverride?: number;
  /** Preview only: start with the stuck sheet open, or a break running to this time. */
  previewStuckSheet?: boolean;
  previewBreakEnd?: number;
};

const padTop = "pt-[max(1.25rem,env(safe-area-inset-top))]";
const padBottom = "pb-[max(1.5rem,env(safe-area-inset-bottom))]";
const SKY = MODES.steady.sky;

// 0 until the first tick after mount (Date.now() can't be read during prerender). Ticks every 30 s.
function useNow(override?: number) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (override !== undefined) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [override]);
  return override ?? now;
}

const dateLine = (now: number) =>
  new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "America/Denver" }).format(now);

/** Small action button, 44px tall. */
function Chip({
  children,
  onClick,
  disabled,
  tone = "soft",
  className = "",
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: "soft" | "quiet" | "dark";
  className?: string;
}) {
  const t = {
    soft: "bg-white/80 text-[#3d2a91] ring-1 ring-black/5 active:bg-white",
    quiet: "text-[#6c6290] underline-offset-4 hover:underline",
    dark: "text-white/75 underline-offset-4 hover:underline",
  }[tone];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-60 ${t} ${className}`}
    >
      {children}
    </button>
  );
}

/* ---------------- Break timer ---------------- */

// The end time is kept in localStorage (lib/break-timer.ts), so a break survives the app being closed.
function useBreak(override?: number, initialEnd?: number) {
  const [endsAt, setEndsAt] = useState<number | null>(initialEnd ?? null);
  const [now, setNow] = useState(override ?? 0);
  const chimed = useRef(false);
  useEffect(() => {
    if (override !== undefined) return;
    const t = setTimeout(() => {
      const at = Date.now();
      const s = breakState(loadBreak(), at);
      setNow(at);
      if (s.kind === "over") chimed.current = true; // it ended while the app was closed: say so calmly, no chime
      setEndsAt(s.kind === "none" ? null : s.endsAt);
    }, 0);
    return () => clearTimeout(t);
  }, [override]);
  useEffect(() => {
    if (override !== undefined || endsAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [override, endsAt]);
  const state: BreakState = endsAt === null || now === 0 ? { kind: "none" } : breakState(String(endsAt), now);
  useEffect(() => {
    if (override === undefined && state.kind === "over" && !chimed.current) {
      chimed.current = true;
      chime();
    }
  }, [override, state.kind]);
  const set = (end: number | null) => {
    setEndsAt(end);
    saveBreak(end);
  };
  return {
    state,
    /** Call from the click itself: mobile only allows audio that starts from a tap. */
    start() {
      primeAudio();
      chimed.current = false;
      setNow(Date.now());
      set(Date.now() + BREAK_MS);
    },
    extend() {
      primeAudio();
      chimed.current = false;
      const at = Date.now();
      setNow(at);
      set((state.kind === "running" ? state.endsAt : at) + EXTEND_MS);
    },
    clear() {
      set(null);
    },
  };
}

function BreakCard({ state, onExtend, onClear }: { state: BreakState; onExtend: () => void; onClear: () => void }) {
  if (state.kind === "none") return null;
  const over = state.kind === "over";
  return (
    <section
      aria-label="Break"
      className="rise relative overflow-hidden rounded-[2rem] p-5 text-white shadow-[0_18px_36px_-20px_rgba(20,70,70,0.8)]"
      style={{ background: MODES.low.sky }}
    >
      <Landscape tone="low" className="pointer-events-none absolute inset-x-0 bottom-0 w-full opacity-30" />
      <div className="relative flex flex-col gap-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{over ? "Break" : "On a break"}</p>
        {over ? (
          <h2 className="font-display text-[2.4rem] leading-[1.1]">
            Break&apos;s <em>over</em>
          </h2>
        ) : (
          <p role="timer" aria-label="Time left on your break" className="font-display text-[5rem] leading-none tabular-nums">
            {countdownText(state.remainingMs)}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Pill variant="glass" onClick={onExtend} className="min-h-14! text-base">
            +5 min
          </Pill>
          <Pill variant={over ? "light" : "glass"} onClick={onClear} className="min-h-14! text-base">
            {over ? "Back to it" : "Cancel"}
          </Pill>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Stuck options ---------------- */

type StuckTask = { id: string; title: string } | null;

function Option({
  icon,
  title,
  hint,
  tone,
  disabled,
  onClick,
  href,
}: {
  icon: ReactNode;
  title: string;
  hint: string;
  tone: "low" | "steady" | "flow";
  disabled?: boolean;
  onClick?: () => void;
  href?: string;
}) {
  const m = MODES[tone];
  const cls = `flex min-h-16 w-full items-center gap-3 rounded-[1.5rem] px-4 py-3 text-left transition active:scale-[0.99] ${m.card} ${
    disabled ? "opacity-50" : ""
  }`;
  const body = (
    <>
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-full ${m.iconBg} ${m.iconFg}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="font-display block text-xl leading-tight">{title}</span>
        <span className="block text-sm text-[#5c5384]">{hint}</span>
      </span>
    </>
  );
  if (href && !disabled)
    return (
      <a href={href} onClick={onClick} className={cls}>
        {body}
      </a>
    );
  return (
    <button disabled={disabled} onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

/** The three ways out when stuck, in order: break, talk it through, moved it forward. */
function StuckOptions({
  task,
  busy,
  copied,
  onBreak,
  onTalk,
  onBlock,
  shelf,
}: {
  task: StuckTask;
  busy: boolean;
  copied: boolean | null;
  onBreak: () => void;
  onTalk: () => void;
  onBlock: () => void;
  shelf?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Option icon={<Coffee className="size-5" />} title="I need a break" hint="15 minutes, then a gentle chime" tone="low" onClick={onBreak} />
      {shelf}
      <Option
        icon={<MessageCircle className="size-5" />}
        title="Talk it through"
        hint="Open Claude to work it out or break it into steps"
        tone="steady"
        disabled={!task}
        href={task ? talkLink(task.title, task.id, "Linear") : undefined}
        onClick={onTalk}
      />
      {copied !== null && task && (
        <p role="status" className="px-3 text-sm text-[#5c5384]">
          {copied ? "Copied the message too. If Claude opens empty, paste it." : "If Claude opens empty, press and hold the message to copy it."}
        </p>
      )}
      <Option
        icon={<Flag className="size-5" />}
        title="Moved it forward"
        hint="I did all I could but ran into a road block"
        tone="flow"
        disabled={!task || busy}
        onClick={onBlock}
      />
      {!task && <p className="px-3 text-sm text-[#6c6290]">Talk it through and Moved it forward need a task. Check one out first.</p>}
    </div>
  );
}

/** Frame for the bottom sheets: dim backdrop, close button, Escape. */
function SheetFrame({ label, title, onClose, children }: { label: string; title: ReactNode; onClose: () => void; children: ReactNode }) {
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
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="flex size-11 items-center justify-center rounded-full bg-white ring-1 ring-[#e3dcf8]">
            <X className="size-5 text-[#3d2a91]" />
          </button>
        </div>
        <div className="overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

/* ---------------- Sections ---------------- */

function CheckedOutCard({
  co,
  now,
  busy,
  onAction,
  onStuck,
  onSwap,
}: {
  co: NonNullable<Board["checkedOut"]>;
  now: number;
  busy: boolean;
  onAction: TodayProps["onAction"];
  onStuck: () => void;
  onSwap: () => void;
}) {
  const started = new Date(co.startedAt);
  const mins = now > 0 ? Math.max(0, Math.round((now - started.getTime()) / 60000)) : null;
  return (
    <section
      aria-label="Checked out"
      className="rise relative overflow-hidden rounded-[2rem] p-5 text-white shadow-[0_18px_36px_-20px_rgba(60,40,140,0.8)]"
      style={{ background: SKY }}
    >
      <Landscape tone="steady" className="pointer-events-none absolute inset-x-0 bottom-0 w-full opacity-30" />
      <div className="relative flex flex-col gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{co.issue.tag}</p>
          <h2 className="font-display mt-2 text-[2rem] leading-[1.12]">{co.issue.title}</h2>
          <p className="mt-2 text-sm text-white/80">
            Checked out {formatClock(started)}
            {mins !== null && ` · ${mins} min so far`}
          </p>
        </div>
        <Pill variant="light" disabled={busy} onClick={() => onAction({ action: "checkin", mode: "ready" })}>
          Check in
        </Pill>
        <div className="grid grid-cols-2 gap-3">
          <Pill
            variant="glass"
            disabled={busy}
            onClick={() => onAction({ action: "checkin", mode: "done" })}
            className="min-h-14! text-base"
          >
            <Check className="size-5" /> Done
          </Pill>
          <Pill variant="glass" disabled={busy} onClick={onStuck} className="min-h-14! text-base">
            Stuck?
          </Pill>
        </div>
        {co.onToday && (
          <Chip tone="dark" disabled={busy} onClick={onSwap} className="mx-auto">
            Swap
          </Chip>
        )}
      </div>
    </section>
  );
}

function TodayRow({
  issue,
  index,
  busy,
  onAction,
  onSwap,
}: {
  issue: BoardIssue;
  index: number;
  busy: boolean;
  onAction: TodayProps["onAction"];
  onSwap: () => void;
}) {
  const tone = projectTone(issue.tag);
  const card = tone ? MODES[tone].card : "bg-white ring-1 ring-[#e3dcf8]";
  const ink = tone ? MODES[tone].iconFg : "text-[#3d2a91]";
  const tickBg = tone ? MODES[tone].iconBg : "bg-[#ebe5ff]";
  return (
    <li
      style={{ animationDelay: `${index * 60}ms` }}
      className={`rise flex flex-col gap-3 rounded-[1.75rem] p-4 ${card} ${issue.done ? "opacity-70" : ""}`}
    >
      <div className="flex items-start gap-3">
        {issue.done ? (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#2f9e6e] text-white" role="img" aria-label="Done">
            <Check className="size-6" />
          </span>
        ) : (
          <button
            aria-label={`Mark done: ${issue.title}`}
            disabled={busy}
            onClick={() => onAction({ action: "done", id: issue.id })}
            className={`flex size-11 shrink-0 items-center justify-center rounded-full ring-2 ring-white/80 transition active:scale-95 disabled:opacity-60 ${tickBg} ${ink}`}
          >
            <Check className="size-5 opacity-50" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className={`text-xs font-semibold uppercase tracking-[0.14em] ${ink} opacity-80`}>{issue.tag}</p>
          <p className={`font-display mt-1 text-[1.3rem] leading-snug ${issue.done ? "line-through decoration-1" : ""}`}>{issue.title}</p>
        </div>
      </div>
      {!issue.done && (
        <div className="flex flex-wrap items-center gap-2 pl-14">
          <Chip disabled={busy} onClick={() => onAction({ action: "checkout", id: issue.id })}>
            I&apos;m working on it
          </Chip>
          <Chip tone="quiet" disabled={busy} onClick={onSwap}>
            Swap
          </Chip>
        </div>
      )}
    </li>
  );
}

function IssuePicker({ issues, busy, onPick, label }: { issues: BoardIssue[]; busy: boolean; onPick: (i: BoardIssue) => void; label: string }) {
  return (
    <ul className="flex flex-col gap-2">
      {issues.map((i) => {
        const tone = projectTone(i.tag);
        return (
          <li key={i.id}>
            <button
              disabled={busy}
              onClick={() => onPick(i)}
              aria-label={`${label}: ${i.title}`}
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
  );
}

/** Bottom sheet: pick a Ready issue to swap in. `fromId` is the issue being swapped out. */
function SwapSheet({
  fromId,
  busy,
  onLoadPart,
  onAction,
  onClose,
}: {
  fromId: string;
  busy: boolean;
  onLoadPart: TodayProps["onLoadPart"];
  onAction: TodayProps["onAction"];
  onClose: () => void;
}) {
  const [issues, setIssues] = useState<BoardIssue[] | null | undefined>(undefined); // undefined = loading, null = failed
  useEffect(() => {
    let live = true;
    onLoadPart("swap").then((r) => live && setIssues(r));
    return () => {
      live = false;
    };
  }, [onLoadPart]);
  return (
    <SheetFrame
      label="Swap for another task"
      title={
        <>
          Swap for <em>another</em>
        </>
      }
      onClose={onClose}
    >
      {issues === undefined && <div className="h-16 animate-pulse rounded-2xl bg-[#ece6ff]" />}
      {issues === null && <p className="py-4 text-center text-sm text-[#6c6290]">Couldn&apos;t load that list. Close this and try again.</p>}
      {issues && issues.length === 0 && <p className="py-4 text-center text-sm text-[#6c6290]">Nothing Ready in the current cycle to swap in.</p>}
      {issues && issues.length > 0 && (
        <IssuePicker
          issues={issues}
          busy={busy}
          label="Swap in"
          onPick={async (i) => {
            if (await onAction({ action: "swap", id: fromId, newId: i.id })) onClose();
          }}
        />
      )}
    </SheetFrame>
  );
}

function BreakShelf({ busy, onLoadPart, onAction }: { busy: boolean; onLoadPart: TodayProps["onLoadPart"]; onAction: TodayProps["onAction"] }) {
  const [open, setOpen] = useState(false);
  const [issues, setIssues] = useState<BoardIssue[] | null | undefined>(undefined);
  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      setIssues(undefined);
      onLoadPart("break").then(setIssues);
    }
  }
  return (
    <section className="rounded-[1.5rem] px-1">
      <button
        onClick={toggle}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-center gap-1.5 text-sm font-medium text-[#1f6b55] underline-offset-4 hover:underline"
      >
        or do something lighter
        <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="flex flex-col gap-2 rounded-[1.5rem] bg-[#e3f4eb] p-2">
          {issues === undefined && <div className="h-14 animate-pulse rounded-2xl bg-white/60" />}
          {issues === null && <p className="px-3 py-2 text-sm text-[#1f6b55]">Couldn&apos;t load the shelf. Close it and try again.</p>}
          {issues && issues.length === 0 && <p className="px-3 py-2 text-sm text-[#1f6b55]">Nothing Ready on the break shelf.</p>}
          {issues && issues.length > 0 && (
            <IssuePicker
              issues={issues}
              busy={busy}
              label="Take a break with"
              onPick={async (i) => {
                if (await onAction({ action: "break", id: i.id })) setOpen(false);
              }}
            />
          )}
        </div>
      )}
    </section>
  );
}

function CaptureBox({
  busy,
  onAction,
  focus,
  onFocused,
}: {
  busy: boolean;
  onAction: TodayProps["onAction"];
  focus?: boolean;
  onFocused?: () => void;
}) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!focus) return;
    ref.current?.scrollIntoView({ block: "center" });
    ref.current?.focus();
    onFocused?.();
  }, [focus, onFocused]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const title = text.trim();
    if (!title) return;
    if (await onAction({ action: "capture", title })) setText("");
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-[1.75rem] bg-white p-4 shadow-[0_12px_30px_-22px_rgba(60,40,140,0.6)]">
      <label htmlFor="capture" className="text-sm font-semibold text-[#6c6290]">
        Quick capture
      </label>
      <div className="flex gap-2">
        <Input
          id="capture"
          ref={ref}
          value={text}
          maxLength={200}
          onChange={(e) => setText(e.target.value)}
          placeholder="Something on your mind"
          className="h-12 flex-1 rounded-full bg-[#faf8ff] px-4 text-base"
        />
        <button
          type="submit"
          disabled={busy || !text.trim()}
          aria-label="Capture"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#5b3fd0] text-white transition active:scale-95 disabled:opacity-50"
        >
          <Plus className="size-6" />
        </button>
      </div>
    </form>
  );
}

function FollowUps({ issues, busy, onAction }: { issues: BoardIssue[]; busy: boolean; onAction: TodayProps["onAction"] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm text-[#6c6290]">Follow-ups</h2>
      <ul className="flex flex-col gap-2">
        {issues.map((i) => (
          <li key={i.id} className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-2 ring-1 ring-[#e3dcf8]">
            <div className="min-w-0 flex-1 py-1">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8a7fb5]">
                {i.status} · {i.tag}
              </p>
              <p className="mt-0.5 leading-snug text-[#3a3166]">{i.title}</p>
            </div>
            <Chip tone="quiet" disabled={busy} onClick={() => onAction({ action: "hide", id: i.id })}>
              Hide
            </Chip>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- Screen ---------------- */

function Header({ now, count }: { now: number; count?: string }) {
  return (
    <header className="relative overflow-hidden text-white" style={{ background: SKY }}>
      <div className={`relative z-10 mx-auto w-full max-w-md px-6 pb-28 ${padTop}`}>
        <div className="flex min-h-11 items-center justify-between">
          <span className="text-sm font-medium text-white/80">{now > 0 ? dateLine(now) : " "}</span>
          {count && <span className="rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/30">{count}</span>}
        </div>
        <h1 className="font-display mt-4 text-[2.5rem] leading-[1.08]">
          <em>Today</em>
        </h1>
      </div>
      <Landscape tone="dawn" className="absolute inset-x-0 bottom-0 w-full" />
    </header>
  );
}

function Sheet({ children }: { children: ReactNode }) {
  return (
    <section
      className={`relative -mt-8 flex-1 rounded-t-[2rem] bg-[#faf8ff] px-5 pt-7 shadow-[0_-14px_30px_-18px_rgba(60,40,140,0.55)] ${padBottom}`}
    >
      <div className="mx-auto flex max-w-md flex-col gap-4">{children}</div>
    </section>
  );
}

export function TodayScreen(props: TodayProps) {
  const { view, busy, message, onAction, onLoadPart, onRetry, onStuck } = props;
  const now = useNow(props.nowOverride);
  const [swapFrom, setSwapFrom] = useState<string | null>(null);
  const [stuckOpen, setStuckOpen] = useState(props.previewStuckSheet ?? false);
  const [copied, setCopied] = useState<boolean | null>(null);
  const brk = useBreak(props.nowOverride, props.previewBreakEnd);
  const board = view.kind === "board" ? view.board : null;
  const task: StuckTask = board?.checkedOut ? { id: board.checkedOut.issue.id, title: board.checkedOut.issue.title } : null;

  function startBreak() {
    brk.start();
    setStuckOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function talk() {
    if (task) setCopied(await copyTalkPrompt(task.title, task.id, "Linear"));
  }
  async function block() {
    if (await onAction({ action: "block" })) setStuckOpen(false);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Header now={now} count={board ? countText(board.count, board.cap) : undefined} />
      <Sheet>
        {message && (
          <p role="status" className="rise rounded-2xl bg-[#ebe5ff] px-4 py-3 text-center text-sm font-medium text-[#3d2a91]">
            {message}
          </p>
        )}

        {view.kind === "loading" && (
          <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
            <div className="h-56 animate-pulse rounded-[2rem] bg-[#ddd3ff]" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-[1.75rem] bg-[#ece6ff]" />
            ))}
          </div>
        )}

        {view.kind === "error" && (
          <div className="flex flex-col gap-3 rounded-[1.75rem] bg-white p-5 text-center">
            <p className="text-[#3a3166]">{view.message}</p>
            <Pill variant="soft" onClick={onRetry}>
              Try again
            </Pill>
          </div>
        )}

        {view.kind === "linearOnly" && (
          <p className="rounded-[1.75rem] bg-white p-5 text-center text-[#3a3166]">
            Today needs Linear. This page is off while tasks come from Notion.
          </p>
        )}

        {board && (
          <>
            <BreakCard state={brk.state} onExtend={brk.extend} onClear={brk.clear} />

            {board.checkedOut && (
              <CheckedOutCard
                co={board.checkedOut}
                now={now}
                busy={busy}
                onAction={onAction}
                onStuck={() => {
                  setCopied(null);
                  setStuckOpen(true);
                }}
                onSwap={() => setSwapFrom(board.checkedOut!.issue.id)}
              />
            )}

            {board.today.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="px-1 text-sm text-[#6c6290]">On your list</h2>
                <ul className="flex flex-col gap-3">
                  {board.today.map((i, n) => (
                    <TodayRow key={i.id} issue={i} index={n} busy={busy} onAction={onAction} onSwap={() => setSwapFrom(i.id)} />
                  ))}
                </ul>
              </section>
            )}

            {!board.checkedOut && board.today.length === 0 && (
              <p className="rounded-[1.75rem] bg-white p-5 text-center text-[#3a3166]">
                Nothing on Today yet. Add the Today label to an issue in Linear, or capture a thought below.
              </p>
            )}

            {board.canPull && (
              <Pill variant="soft" disabled={busy} onClick={() => onAction({ action: "pull" })}>
                <Plus className="size-5" /> Pull one more
              </Pill>
            )}

            <Link
              href="/"
              className="flex min-h-16 w-full items-center justify-center gap-2 rounded-full bg-white/70 px-6 text-lg font-semibold text-[#3d2a91] ring-1 ring-[#cfc4f5] transition active:scale-[0.98] active:bg-white"
            >
              <Timer className="size-5" /> Start a timer
            </Link>

            <CaptureBox busy={busy} onAction={onAction} focus={props.focusCapture} onFocused={props.onCaptureFocused} />

            <section aria-label="Stuck" className="flex flex-col gap-2">
              <h2 className="px-1 text-sm text-[#6c6290]">Stuck?</h2>
              <StuckOptions
                task={task}
                busy={busy}
                copied={copied}
                onBreak={startBreak}
                onTalk={talk}
                onBlock={block}
                shelf={<BreakShelf busy={busy} onLoadPart={onLoadPart} onAction={onAction} />}
              />
            </section>

            {board.followUps.length > 0 && <FollowUps issues={board.followUps} busy={busy} onAction={onAction} />}
          </>
        )}
      </Sheet>

      {stuckOpen && (
        <SheetFrame
          label="Stuck options"
          title={
            <>
              What would <em>help</em>?
            </>
          }
          onClose={() => setStuckOpen(false)}
        >
          <div className="flex flex-col gap-2">
            <StuckOptions task={task} busy={busy} copied={copied} onBreak={startBreak} onTalk={talk} onBlock={block} />
            {task && (
              <Chip tone="quiet" disabled={busy} onClick={() => onStuck(task.id)} className="mx-auto">
                Start a focus timer instead
              </Chip>
            )}
          </div>
        </SheetFrame>
      )}

      {swapFrom && (
        <SwapSheet fromId={swapFrom} busy={busy} onLoadPart={onLoadPart} onAction={onAction} onClose={() => setSwapFrom(null)} />
      )}
    </div>
  );
}
