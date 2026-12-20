import { useState, type ReactNode } from "react";
import { Check, ChevronDown, Coffee, Hourglass, Shuffle } from "lucide-react";
import type { Mode } from "@/lib/app-state";
import { Blobs, Landscape, Ring } from "./art";
import { Pill, TextButton } from "./pill";
import { MODES } from "./theme";

export function fmt(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

const padTop = "pt-[max(1.25rem,env(safe-area-inset-top))]";
const padBottom = "pb-[max(1.5rem,env(safe-area-inset-bottom))]";

/** Calm light screen with soft circles behind the content. */
export function Light({ children, bg }: { children?: ReactNode; bg?: string }) {
  return (
    <div className="relative flex min-h-dvh flex-col" style={bg ? { background: bg } : undefined}>
      <Blobs />
      <main className={`relative mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-6 ${padTop} ${padBottom}`}>
        {children}
      </main>
    </div>
  );
}

/** Full-bleed gradient screen (timer, check-in, break). */
export function Immersive({
  sky,
  tone,
  children,
}: {
  sky: string;
  tone?: "low" | "steady" | "flow" | "sage" | "dawn";
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden text-white" style={{ background: sky }}>
      {tone && <Landscape tone={tone} className="pointer-events-none absolute inset-x-0 bottom-0 w-full opacity-70" />}
      <main className={`relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-6 ${padTop} ${padBottom}`}>
        {children}
      </main>
    </div>
  );
}

function Title({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h1 className={`font-display text-[2.2rem] leading-[1.12] ${className}`}>{children}</h1>;
}

/** Top of a full-screen view: back down to Today, the timer keeps running. */
function ToToday({ onList }: { onList?: () => void }) {
  if (!onList) return null;
  return (
    <button
      onClick={onList}
      className="mx-auto -mb-1 flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-white/80 active:bg-white/10"
    >
      <ChevronDown className="size-4" /> Today
    </button>
  );
}

/* ---------------- Focus timer ---------------- */

export function FocusScreen({
  mode,
  kind,
  title,
  firstStep,
  remainingMs,
  totalMs,
  onDone,
  onStuck,
  onStop,
  onList,
}: {
  mode: Mode;
  kind: "focus" | "switch";
  title: string;
  firstStep: string;
  remainingMs: number;
  totalMs: number;
  onDone: () => void;
  onStuck: () => void;
  onStop: () => void;
  onList?: () => void;
}) {
  const m = MODES[mode];
  return (
    <Immersive sky={m.sky} tone={mode}>
      <ToToday onList={onList} />
      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <span className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold ring-1 ring-white/25">
          <m.Icon className="size-4" />
          {kind === "switch" ? "Okay, something else for a bit." : m.label}
        </span>
        <Title className="text-[2rem]">{title}</Title>
        <p className="text-white/75">{firstStep}</p>
      </div>

      <div className="flex flex-1 items-center justify-center">
        <Ring progress={totalMs > 0 ? remainingMs / totalMs : 0}>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">Focus</span>
          <span className="mt-1 text-[4.2rem] font-light leading-none tabular-nums" aria-live="off">
            {fmt(remainingMs)}
          </span>
        </Ring>
      </div>

      <div className="flex flex-col gap-3">
        <Pill variant="light" onClick={onDone} className="min-h-20 text-xl">
          <Check className="size-6" /> Done
        </Pill>
        <Pill variant="glass" onClick={onStuck}>
          I&apos;m stuck
        </Pill>
        <TextButton tone="dark" onClick={onStop}>
          Stop for now
        </TextButton>
      </div>
    </Immersive>
  );
}

/* ---------------- Check-in ---------------- */

export function CheckInScreen({
  pitStop,
  onKeep,
  onDone,
  onStuck,
  onWaiting,
  onStop,
  onList,
}: {
  pitStop: boolean;
  onKeep: () => void;
  onDone: () => void;
  onStuck: () => void;
  onWaiting?: () => void;
  onStop: () => void;
  onList?: () => void;
}) {
  return (
    <Immersive sky="linear-gradient(180deg,#3a1d6e 0%,#a3466f 52%,#ff9b6a 100%)" tone="flow">
      <ToToday onList={onList} />
      <div className="rise flex flex-1 flex-col justify-center gap-5">
        <div>
          <Title className="text-[3rem]">That&apos;s time.</Title>
          <p className="font-display mt-1 text-[1.8rem] italic text-white/85">How&apos;s it going?</p>
        </div>
        {pitStop && (
          <div className="flex items-start gap-3 rounded-3xl bg-white/15 p-4 ring-1 ring-white/30 backdrop-blur">
            <Coffee className="mt-0.5 size-6 shrink-0" />
            <p>You&apos;ve been at it a while. Take 2 minutes? Grab some water, stretch, then jump back in.</p>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <Pill variant="light" onClick={onKeep} className="min-h-20 text-xl">
          Keep going
        </Pill>
        <Pill variant="glass" onClick={onDone}>
          <Check className="size-5" /> Done
        </Pill>
        <Pill variant="glass" onClick={onStuck}>
          I&apos;m stuck
        </Pill>
        {onWaiting && (
          <Pill variant="glass" onClick={onWaiting}>
            <Hourglass className="size-5" /> Moved it forward
          </Pill>
        )}
        <TextButton tone="dark" onClick={onStop}>
          Stop for now
        </TextButton>
      </div>
    </Immersive>
  );
}

/* ---------------- Break ---------------- */

export function BreakScreen({
  idea,
  note,
  remainingMs,
  over,
  onAnother,
  onBack,
  onStop,
  onList,
}: {
  idea: string;
  note: string;
  remainingMs: number;
  over: boolean;
  onAnother: () => void;
  onBack: () => void;
  onStop: () => void;
  onList?: () => void;
}) {
  return (
    <Immersive sky="linear-gradient(180deg,#123d37 0%,#2f7a62 55%,#8fc79a 100%)" tone="sage">
      <ToToday onList={onList} />
      <div className="flex flex-1 items-center justify-center">
        <div className="relative flex size-[19rem] items-center justify-center">
          <div className="breathe absolute inset-0 rounded-full bg-white/10" />
          <div className="breathe absolute inset-7 rounded-full bg-white/10" style={{ animationDelay: "0.5s" }} />
          <div className="breathe absolute inset-14 rounded-full bg-white/15" style={{ animationDelay: "1s" }} />
          <div className="relative flex max-w-[11rem] flex-col items-center text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75">
              {over ? "Break's over." : "Take a break"}
            </span>
            {over ? (
              <p className="font-display mt-2 text-3xl">Ready when you are.</p>
            ) : (
              <>
                <p className="font-display mt-2 text-[1.7rem] leading-tight">{idea}</p>
                {note && <p className="mt-2 text-sm text-white/80">{note}</p>}
                <p className="mt-3 text-3xl font-light tabular-nums">{fmt(remainingMs)}</p>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        {!over && (
          <Pill variant="glass" onClick={onAnother}>
            <Shuffle className="size-5" /> Another idea
          </Pill>
        )}
        <Pill variant="light" onClick={onBack} className="min-h-20 text-xl">
          I&apos;m back
        </Pill>
        <TextButton tone="dark" onClick={onStop}>
          Stop for now
        </TextButton>
      </div>
    </Immersive>
  );
}

/* ---------------- Moved it forward (waiting) ---------------- */

export function WaitingScreen({
  title,
  busy,
  onSave,
  onCancel,
}: {
  title: string;
  busy: boolean;
  onSave: (note: string) => void;
  onCancel: () => void;
}) {
  const [note, setNote] = useState("");
  return (
    <Light>
      <div className="rise flex flex-1 flex-col justify-center gap-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#8a7fb5]">Moved forward</p>
          <Title className="text-[2.2rem]">{title}</Title>
          <p className="mt-2 text-lg text-[#6c6290]">What are you waiting on? One line is plenty.</p>
        </div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder="Need my number. Call back."
          className="w-full resize-none rounded-3xl bg-white p-4 text-lg text-[#3a2f66] shadow-[0_12px_30px_-20px_rgba(60,40,140,0.6)] outline-none ring-1 ring-[#e3dcf7] focus:ring-2 focus:ring-[#5b3fd0]"
        />
        <p className="text-sm text-[#6c6290]">It moves to Waiting On and leaves your Today list. Duet will check in on it.</p>
      </div>
      <div className="flex flex-col gap-3">
        <Pill variant="light" onClick={() => onSave(note)} disabled={busy} className="min-h-20 text-xl">
          Save and move on
        </Pill>
        <TextButton onClick={onCancel}>Never mind</TextButton>
      </div>
    </Light>
  );
}
