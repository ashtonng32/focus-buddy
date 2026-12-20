"use client";

import type { ReactNode } from "react";
import { Check, ChevronRight, Coffee, Hourglass, Maximize2, MessageCircleHeart, Play, Shuffle } from "lucide-react";
import type { Mode } from "@/lib/app-state";
import { Landscape, Ring } from "./art";
import { Pill, PillLink, TextButton } from "./pill";
import { fmt } from "./screens";
import { MODES } from "./theme";

// The top of Today: what you're on right now. You check a task out to work on it; when you're stuck or unmotivated,
// the same card starts a timer on it (decision 0013). One card that changes with the moment (checked out, timer,
// time's up, break, stuck, done). Pure: state in, actions out, so the preview can render it.

export type NowState =
  /** `quick`: no Today list to start from (Notion, or Linear down), so offer a timer on the next task. */
  | { kind: "idle"; quick: boolean }
  | {
      kind: "timer";
      mode: Mode;
      taskKind: "focus" | "switch";
      title: string;
      tag: string | null;
      firstStep: string | null;
      remainingMs: number;
      totalMs: number;
      /** Over 90 minutes of flow: the time's-up card suggests a pit stop. */
      pitStop: boolean;
      /** Moved it forward is offered (a phone timer on a task). */
      canWait: boolean;
      /** Full-screen focus view is offered (a phone timer). */
      canExpand: boolean;
    }
  | { kind: "break"; idea: string; note: string; remainingMs: number; over: boolean }
  | { kind: "checkedOut"; title: string; tag: string; since: string; canSwap: boolean }
  | { kind: "done"; title: string; failed: string | null }
  /** `canTimer`: stuck on a checked-out task with no timer yet, so a timer is the first offer. */
  | { kind: "stuck"; title: string; canWait: boolean; canSwitch: boolean; canTimer: boolean }
  | { kind: "talk"; title: string; prompt: string; claudeHref: string; copied: boolean | null }
  | { kind: "back"; title: string; minutes: Record<Mode, number> };

export type NowAction =
  | "done" | "stuck" | "stop" | "keep" | "expand" | "another" | "backFromBreak" | "next" | "break" | "switch" | "talk"
  | "copy" | "talkBack" | "waiting" | "swap" | "timer" | "else" | "cancelStuck" | "quick" | "checkin" | "stopTimer"
  | { resume: Mode };

type Props = { state: NowState; busy: boolean; onAction: (a: NowAction) => void };

const SUNSET = "linear-gradient(180deg,#3a1d6e 0%,#a3466f 52%,#ff9b6a 100%)";
const SAGE = "linear-gradient(180deg,#123d37 0%,#2f7a62 55%,#8fc79a 100%)";

/** Big gradient card with the mode's landscape, like the full-screen timer in miniature. */
function SkyCard({ sky, tone, label, children }: { sky: string; tone: "low" | "steady" | "flow" | "sage"; label: string; children: ReactNode }) {
  return (
    <section
      aria-label={label}
      className="rise relative overflow-hidden rounded-[2rem] p-5 text-white shadow-[0_18px_36px_-20px_rgba(60,40,140,0.8)]"
      style={{ background: sky }}
    >
      <Landscape tone={tone} className="pointer-events-none absolute inset-x-0 bottom-0 w-full opacity-30" />
      <div className="relative flex flex-col gap-4">{children}</div>
    </section>
  );
}

function LightCard({ label, children, bg = "bg-white" }: { label: string; children: ReactNode; bg?: string }) {
  return (
    <section aria-label={label} className={`rise flex flex-col gap-4 rounded-[2rem] p-5 shadow-[0_12px_30px_-20px_rgba(60,40,140,0.6)] ${bg}`}>
      {children}
    </section>
  );
}

const Eyebrow = ({ children, dark }: { children: ReactNode; dark?: boolean }) => (
  <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${dark ? "text-white/75" : "text-[#8a7fb5]"}`}>{children}</p>
);
const CardTitle = ({ children }: { children: ReactNode }) => (
  <h2 className="font-display mt-1.5 text-[1.85rem] leading-[1.12] [overflow-wrap:anywhere]">{children}</h2>
);

/** Compact option row (stuck menu). */
function Option({ Icon, tone, title, sub, disabled, onClick }: {
  Icon: typeof Coffee; tone: string; title: string; sub: string; disabled?: boolean; onClick: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-[1.5rem] p-3 text-left transition active:scale-[0.98] disabled:opacity-60 ${tone}`}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/70">
        <Icon className="size-5" />
      </span>
      <span className="flex-1">
        <span className="font-display block text-[1.2rem] leading-tight">{title}</span>
        <span className="text-sm opacity-75">{sub}</span>
      </span>
      <ChevronRight className="size-5 opacity-50" />
    </button>
  );
}

export function NowCard({ state: s, busy, onAction: act }: Props) {
  switch (s.kind) {
    case "idle":
      return (
        <section aria-label="Now" className="rise rounded-[2rem] border-[1.5px] border-dashed border-[#d6cdf5] px-5 py-4">
          <Eyebrow>Now</Eyebrow>
          {s.quick ? (
            <Pill disabled={busy} onClick={() => act("quick")} className="mt-3 min-h-14! text-base">
              <Play className="size-5 fill-current" /> Start a timer
            </Pill>
          ) : (
            <p className="font-display mt-1 text-[1.35rem] italic text-[#6c6290]">
              Nothing checked out. Pick one below.
            </p>
          )}
        </section>
      );

    case "timer": {
      const m = MODES[s.mode];
      if (s.remainingMs <= 0) {
        return (
          <SkyCard sky={SUNSET} tone="flow" label="Time's up">
            <div>
              <Eyebrow dark>{s.title}</Eyebrow>
              <h2 className="font-display mt-1.5 text-[2.2rem] leading-[1.08]">That&apos;s time.</h2>
              <p className="font-display text-[1.4rem] italic text-white/85">How&apos;s it going?</p>
            </div>
            {s.pitStop && (
              <p className="flex items-start gap-2 rounded-2xl bg-white/15 p-3 text-sm ring-1 ring-white/30">
                <Coffee className="mt-0.5 size-5 shrink-0" /> You&apos;ve been at it a while. Two minutes for water and a stretch?
              </p>
            )}
            <Pill variant="light" disabled={busy} onClick={() => act("keep")} className="min-h-16 text-lg">
              Keep going
            </Pill>
            <div className="grid grid-cols-2 gap-3">
              <Pill variant="glass" disabled={busy} onClick={() => act("done")} className="min-h-14! text-base">
                <Check className="size-5" /> Done
              </Pill>
              <Pill variant="glass" disabled={busy} onClick={() => act("stuck")} className="min-h-14! text-base">
                I&apos;m stuck
              </Pill>
            </div>
            {s.canWait && (
              <Pill variant="glass" disabled={busy} onClick={() => act("waiting")} className="min-h-14! text-base">
                <Hourglass className="size-5" /> Moved it forward
              </Pill>
            )}
            <TextButton tone="dark" onClick={() => act("stopTimer")}>Stop the timer</TextButton>
          </SkyCard>
        );
      }
      return (
        <SkyCard sky={m.sky} tone={s.mode} label="Timer running">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25">
              <m.Icon className="size-3.5" />
              {s.taskKind === "switch" ? "Something else for a bit" : m.label}
            </span>
            {s.canExpand && (
              <button
                aria-label="Focus view"
                onClick={() => act("expand")}
                className="flex size-11 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 active:bg-white/25"
              >
                <Maximize2 className="size-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              {s.tag && <Eyebrow dark>{s.tag}</Eyebrow>}
              <h2 className="font-display mt-1.5 text-[1.5rem] leading-[1.15] [overflow-wrap:anywhere]">{s.title}</h2>
              {s.firstStep && <p className="mt-2 text-sm text-white/80">{s.firstStep}</p>}
            </div>
            <Ring progress={s.totalMs > 0 ? s.remainingMs / s.totalMs : 0} size={118} stroke={7}>
              <span className="text-[1.6rem] font-light leading-none tabular-nums">{fmt(s.remainingMs)}</span>
              <span className="mt-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-white/70">left</span>
            </Ring>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Pill variant="light" disabled={busy} onClick={() => act("done")} className="min-h-14! text-base">
              <Check className="size-5" /> Done
            </Pill>
            <Pill variant="glass" disabled={busy} onClick={() => act("stuck")} className="min-h-14! text-base">
              I&apos;m stuck
            </Pill>
          </div>
          <TextButton tone="dark" onClick={() => act("stopTimer")}>Stop the timer</TextButton>
        </SkyCard>
      );
    }

    case "break":
      return (
        <SkyCard sky={SAGE} tone="sage" label="Break">
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <Eyebrow dark>{s.over ? "Break's over" : "Take a break"}</Eyebrow>
              <CardTitle>{s.over ? "Ready when you are." : s.idea}</CardTitle>
              {!s.over && s.note && <p className="mt-2 text-sm text-white/80">{s.note}</p>}
            </div>
            {!s.over && (
              <div className="relative flex size-[118px] shrink-0 items-center justify-center">
                <div className="breathe absolute inset-0 rounded-full bg-white/15" />
                <div className="breathe absolute inset-4 rounded-full bg-white/15" style={{ animationDelay: "0.5s" }} />
                <span className="relative text-[1.6rem] font-light tabular-nums">{fmt(s.remainingMs)}</span>
              </div>
            )}
          </div>
          <Pill variant="light" disabled={busy} onClick={() => act("backFromBreak")} className="min-h-16 text-lg">
            I&apos;m back
          </Pill>
          {!s.over && (
            <Pill variant="glass" disabled={busy} onClick={() => act("another")} className="min-h-14! text-base">
              <Shuffle className="size-5" /> Another idea
            </Pill>
          )}
          <TextButton tone="dark" onClick={() => act("stop")}>Stop for now</TextButton>
        </SkyCard>
      );

    case "checkedOut":
      return (
        <SkyCard sky={MODES.steady.sky} tone="steady" label="Checked out">
          <div>
            <Eyebrow dark>Now · {s.tag}</Eyebrow>
            <CardTitle>{s.title}</CardTitle>
            <p className="mt-2 text-sm text-white/80">{s.since}</p>
          </div>
          <Pill variant="light" disabled={busy} onClick={() => act("timer")} className="min-h-16 text-lg">
            <Play className="size-5 fill-current" /> Start a timer
          </Pill>
          <div className="grid grid-cols-2 gap-3">
            <Pill variant="glass" disabled={busy} onClick={() => act("done")} className="min-h-14! text-base">
              <Check className="size-5" /> Done
            </Pill>
            <Pill variant="glass" disabled={busy} onClick={() => act("stuck")} className="min-h-14! text-base">
              I&apos;m stuck
            </Pill>
          </div>
          <div className="flex justify-center gap-2">
            <TextButton tone="dark" onClick={() => act("checkin")}>Check in</TextButton>
            {s.canSwap && <TextButton tone="dark" onClick={() => act("swap")}>Swap</TextButton>}
          </div>
        </SkyCard>
      );

    case "done":
      return (
        <LightCard label="Done" bg="bg-[linear-gradient(180deg,#fff3e6_0%,#fdf8f1_100%)]">
          <div className="flex items-center gap-4">
            <span
              className="flex size-14 shrink-0 items-center justify-center rounded-full text-white shadow-[0_14px_24px_-12px_rgba(180,68,27,0.7)]"
              style={{ background: "linear-gradient(135deg,#ffb27a,#f0764f)" }}
            >
              <Check className="size-7" strokeWidth={3} />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[1.6rem] leading-tight">Nice, that one&apos;s done.</h2>
              <p className="truncate text-[#6c6290]">{s.title}</p>
            </div>
          </div>
          {s.failed && <p className="rounded-2xl bg-[#fff0d6] px-4 py-3 text-sm text-[#7a4a00]">{s.failed}</p>}
          <div className="grid grid-cols-2 gap-3">
            <Pill disabled={busy} onClick={() => act("next")} className="min-h-14! text-base">
              What&apos;s next?
            </Pill>
            <Pill variant="soft" disabled={busy} onClick={() => act("break")} className="min-h-14! text-base">
              <Coffee className="size-5" /> A break
            </Pill>
          </div>
        </LightCard>
      );

    case "stuck":
      return (
        <LightCard label="Stuck">
          <div>
            <Eyebrow>{s.title}</Eyebrow>
            <h2 className="font-display mt-1.5 text-[1.85rem] leading-tight">What do you need?</h2>
          </div>
          <div className="flex flex-col gap-2">
            {s.canTimer && (
              <Option Icon={Play} tone="bg-[#ece6ff] text-[#4a2fb8]" title="A timer to get going" sub="Pick how you feel. The task stays checked out." disabled={busy} onClick={() => act("timer")} />
            )}
            <Option Icon={Coffee} tone="bg-[#e3f4eb] text-[#1f6b55]" title="A break" sub="Step away for a few minutes." disabled={busy} onClick={() => act("break")} />
            {s.canSwitch && (
              <Option Icon={Shuffle} tone="bg-[#ece6ff] text-[#4a2fb8]" title="Something else for a bit" sub="This one will be here when you come back." disabled={busy} onClick={() => act("switch")} />
            )}
            <Option Icon={MessageCircleHeart} tone="bg-[#ffeadf] text-[#b4441b]" title="Talk it through" sub="Talk it out with Claude." onClick={() => act("talk")} />
            {s.canWait && (
              <Option Icon={Hourglass} tone="bg-[#fff3d6] text-[#8a5a00]" title="Moved it forward" sub="I did what I could. Now I'm waiting." disabled={busy} onClick={() => act("waiting")} />
            )}
          </div>
          <div className="flex justify-center gap-2">
            <TextButton onClick={() => act("cancelStuck")}>Back to it</TextButton>
            {!s.canTimer && <TextButton onClick={() => act("stop")}>Stop for now</TextButton>}
          </div>
        </LightCard>
      );

    case "talk":
      return (
        <LightCard label="Talk it through">
          <div>
            <Eyebrow>{s.title}</Eyebrow>
            <h2 className="font-display mt-1.5 text-[1.85rem] leading-tight">Talk it through</h2>
          </div>
          <p className="rounded-3xl rounded-tl-md bg-[#faf8ff] p-4 text-[#3a2f66] ring-1 ring-[#e3dcf8]">{s.prompt}</p>
          <PillLink href={s.claudeHref} className="min-h-14! text-base">Open Claude</PillLink>
          <div className="grid grid-cols-2 gap-3">
            <Pill variant="soft" onClick={() => act("copy")} className="min-h-14! text-base">
              {s.copied === true ? "Copied" : s.copied === false ? "Hold to copy" : "Copy message"}
            </Pill>
            <Pill variant="outline" disabled={busy} onClick={() => act("talkBack")} className="min-h-14! text-base">
              I&apos;m back
            </Pill>
          </div>
        </LightCard>
      );

    case "back":
      return (
        <LightCard label="Back to it">
          <div>
            <Eyebrow>Back to</Eyebrow>
            <CardTitle>{s.title}</CardTitle>
            <p className="mt-1 text-[#6c6290]">Pick a timer and jump back in.</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(MODES) as Mode[]).map((mode) => {
              const m = MODES[mode];
              return (
                <button
                  key={mode}
                  disabled={busy}
                  onClick={() => act({ resume: mode })}
                  className={`flex flex-col items-center gap-1 rounded-[1.5rem] p-3 transition active:scale-[0.97] disabled:opacity-60 ${m.card} ${m.iconFg}`}
                >
                  <m.Icon className="size-6" />
                  <span className="text-sm font-semibold">{m.label}</span>
                  <span className="text-xs opacity-80">{s.minutes[mode]} min</span>
                </button>
              );
            })}
          </div>
          <TextButton onClick={() => act("else")}>Pick something else</TextButton>
        </LightCard>
      );
  }
}
