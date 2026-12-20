# 0013: Starting a timer is checking out; one screen for both

Date: 2026-12-20. Status: Accepted. Decided by: Ashton (timer = check-out, phone and Mac board); details marked agent are provisional.

## Context
The timer (mood picker, Supabase sessions) and the Today board (Linear) felt like two apps. "I'm working on it" checked a task out but started no timer; a timer started no check-out; "check in" meant two different things; the phone had two home screens.

## Decision
- **A timer on a task is a check-out** (Ashton). Starting one sets the task In Progress and writes the open comment; Done checks it in as Done; Stop for now checks it in as Ready, with the time comment. Stuck leaves it checked out. Keep going extends it. Works the same from the phone, the Mac board and the Kindle (server-side, in `lib/server/now.ts`).
- **The timer rides on the check-out comment** (agent): `Checked out Dec 14 9:05 am · Steady timer, 50 min`, the length counted from check-out. Keep going rewrites the length. Both boards read it, so a timer started on the Mac shows on the phone and the other way round. Old comments without a tail still read as plain check-outs.
- **One phone screen** (agent): `/` and `/today` are the same page. A Now card on top changes with the moment: idle, checked out, timer, time's up, break, stuck, talk it through, back to it, done. Each task has **Start**, which opens "How are you feeling?" (Low, Motivated, Flow, or no timer). The full-screen focus view is one tap away and comes back to Today. The mood-first start screen and the separate Done, Stuck, Back-to-task and Talk screens are gone.
- **Mac board** (Ashton: both): **Start** on each row opens the same moods; the Now card shows a countdown ring, then "That's time. How's it going?" with Keep going, Done, Stuck? and Stop for now, and brings the installed app forward. Stuck? offers Talk it through (claude.ai), a break (the shelf) or Swap, instead of linking to the website. The timer lengths are a config block (10, 50, 90, keep going 30), since the artifact can't read Focus Buddy's Settings.
- **"Check in" is no longer a button word** (agent): the buttons say Stop for now; the Linear comment keeps "checked in".
- **A board write ends a phone timer on a task that is no longer checked out** (agent), so its time's-up notification doesn't come.

## Why
One idea of "Now" across devices, with Linear still the only store for check-outs (0003).

## Alternatives rejected
- Timers stay separate from check-outs: kept the two-apps feeling.
- The Mac board calling Focus Buddy's timer API: needs a token in the artifact (0004).

## Consequences
- A timer started on the Mac has no phone notification; the Mac app comes forward instead (IMPROVEMENTS I9).
- A Mac check-in doesn't end a phone timer until the phone's next board action (I10).
- Timer lengths live in two places (I11).
