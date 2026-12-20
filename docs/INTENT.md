# Focus Buddy: intent

Updated: 2026-12-20

## Why it exists

Ashton has ADHD. Focus Buddy helps him start and keep going on work without guilt. The MVP was timer-first: you picked a mood and a timer before you saw a task. The next version is **list first, timer second**. A Today board always shows the 3 to 5 things that matter today, and the mood timer is there when he gets stuck. Source: [PRD-TODAY-BOARD.md](PRD-TODAY-BOARD.md).

## Who it is for

One user: Ashton. He uses it on his Mac, his Pixel 10 Pro, and a Kindle on his desk.

## Goals

- See today's list at any time on the computer and phone, with no timer running.
- Check out one task at a time; time spent adds up on the Linear issue.
- Capture a new thought from the board without it landing on today's list. Phone capture is later.
- Keep side projects on a separate Break shelf so they don't crowd the board.
- Timers started from Stuck? or the Kindle attach to the checked-out task. Check-out and timer stay separate: check out to work, start a timer when stuck ([0013](decisions/0013-checkout-and-timer-separate.md)).
- Linear stays the one source of truth. The board stores no tasks of its own.

## Non-goals

- Changing the Kindle screen. It stays a timer starter.
- Energy analytics, Duet planning improvements from [PRD-V2.md](PRD-V2.md), time-per-task reports. Later.
- A second task list, or anything that rolls tasks over without Ashton deciding.

## What success looks like

- The board shows the Today list within 2 seconds, without starting a timer.
- After two weeks, Ashton opens the board instead of the timer to start his day.
- Every checked-out session leaves a time comment on its Linear issue.

## Constraints

- Stack and hosting: existing stack, kept (built before 2026-12-04): Next.js 16 on Vercel, Supabase, Linear via `TASKS_PROVIDER=linear`, Web Push. The board is a Claude artifact installed as a desktop app, with its source in `board/` in this repo ([decision 0002](decisions/0002-board-source-in-repo.md)).
- Budget and deadlines: free tiers. Phases 0 and 1 before 2026-12-23. Check-ins pause 2026-12-23 to 2027-01-03, and a new job starts 2027-01-01, so Phases 2 and 3 come in January.
- Legal, privacy, safety: one user, no money. The board runs on Ashton's own Linear connector sign-in and holds no key. Focus Buddy's Linear key stays server-side in Vercel.

## Agent autonomy

- Agents may decide alone: code structure, copy wording inside the existing voice, test approach, small Linear query details.
- Always ask Ashton about: which projects count as main work, the cap of 5, anything that changes Linear statuses or labels in a new way, new connector tools the board asks for, Kindle screen changes.

## Taste

- Calm, short, friendly. No streaks, red, or failure counts.
- The board should feel like a sticky note, not a dashboard.
