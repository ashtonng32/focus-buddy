// The 15-minute break on the Today page. Pure helpers plus the chime. The end time lives in localStorage so a break
// survives the app being closed; nothing here touches Linear.

export const BREAK_MS = 15 * 60_000;
export const EXTEND_MS = 5 * 60_000;
export const BREAK_KEY = "fb.break.endsAt";
/** A finished break older than this is forgotten instead of announced. */
const STALE_MS = 6 * 60 * 60_000;

export type BreakState =
  | { kind: "none" }
  | { kind: "running"; endsAt: number; remainingMs: number }
  | { kind: "over"; endsAt: number };

/** Reads the stored end time. Garbage, or a break that ended long ago, counts as no break. */
export function breakState(stored: string | null, now: number): BreakState {
  const endsAt = Number(stored);
  if (!stored || !Number.isFinite(endsAt) || endsAt <= 0) return { kind: "none" };
  if (endsAt > now) return { kind: "running", endsAt, remainingMs: Math.min(endsAt - now, BREAK_MS * 4) };
  if (now - endsAt > STALE_MS) return { kind: "none" };
  return { kind: "over", endsAt };
}

/** "14:32": minutes and seconds, rounded up so it never shows 0:00 while still running. */
export function countdownText(remainingMs: number): string {
  const s = Math.max(0, Math.ceil(remainingMs / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const loadBreak = (): string | null => {
  try {
    return localStorage.getItem(BREAK_KEY);
  } catch {
    return null;
  }
};
export const saveBreak = (endsAt: number | null) => {
  try {
    if (endsAt === null) localStorage.removeItem(BREAK_KEY);
    else localStorage.setItem(BREAK_KEY, String(endsAt));
  } catch {
    /* storage blocked: the timer still runs while the page is open */
  }
};

/* ---------------- Chime (Web Audio) ---------------- */

let ctx: AudioContext | null = null;

/** Call from the button's click: mobile browsers only allow audio that starts from a tap. */
export function primeAudio() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    /* no audio: the vibration and the screen still show it */
  }
}

/** Two soft notes, then a vibration. Fails quietly if audio was never allowed. */
export function chime() {
  try {
    const c = ctx;
    if (c) {
      void c.resume();
      const t = c.currentTime;
      for (const [freq, at] of [[659.25, 0], [880, 0.35]]) {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "sine";
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t + at);
        g.gain.exponentialRampToValueAtTime(0.18, t + at + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + at + 1.6);
        o.connect(g).connect(c.destination);
        o.start(t + at);
        o.stop(t + at + 1.7);
      }
    }
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    /* ignore */
  }
}
