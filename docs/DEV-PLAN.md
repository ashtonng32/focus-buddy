# Focus Buddy: development plan (Today board)

Updated: 2026-12-20

Build order for the Today board. Spec: [PRD-TODAY-BOARD.md](PRD-TODAY-BOARD.md). Why: [INTENT.md](INTENT.md). The MVP plan is in [PRD.md](PRD.md); the V2 Duet plan is paused ([PLAN-V2.md](PLAN-V2.md), [decision 0005](decisions/0005-duet-work-deferred.md)).

- Finish a phase before starting the next unless Ashton moves an item forward. Note it here when he does.
- Each phase stands alone: Ashton can stop after any of them.
- Test on the Mac and the Pixel. Anything new goes to [LATER.md](../LATER.md).
- Tick items as they land and link the PR or decision.

## Linear rules the build follows

From the spec, summarised. Statuses checked in Linear on 2026-12-10: Backlog, Ready, In Progress, Done all exist in team ASH.

- **Today list:** open issues (Backlog, Ready, In Progress) with the **Today** label, assigned to Ashton.
- **Main projects:** SRI, Nimbus, Blue Gold, Ops Platform (shown as "SRI + Nimbus"). Predictit is in the list too (no issues until it lands). One config list.
- **Break shelf:** Ready issues in any other project (Focus Buddy, Personal, BOM) without the Today label.
- **Cap:** 5 Today issues; a 6th is refused. Done issues count until the 8:30 pm check-in; each Done also clears the Today label from Done issues older than that ([0008](decisions/0008-done-clears-stale-today-labels.md)). When every counted issue is Done, **Pull one more** adds one Ready issue from the current cycle, from a main project.
- **Swap:** a Today task that can't be worked on is swapped for a Ready issue from the current cycle; the old one loses the label and goes back to Ready.
- **Follow-ups:** Today issues in Blocked or In Review show in their own section, don't count toward the 5, and don't stop Pull one more. **Hide** removes the Today label.
- **Check out:** status to In Progress. One at a time; checking out another checks in the first.
- **Check in:** status to Ready, or Done if finished, plus the time comment.
- **Quick capture:** new issue in ASH, assigned to Ashton, status Backlog, no project, label or estimate.
- **No rollover:** the Today label stays until the 8:30 pm check-in, where Ashton decides on each one.

Cap, swap and follow-ups: [decision 0006](decisions/0006-cap-swap-follow-up-capture.md). How check-out time is stored: [decision 0003](decisions/0003-checkout-state-in-linear.md). How timers find the checked-out task: [decision 0004](decisions/0004-timers-use-checked-out-issue.md).

## Phase 0: Labels and views (Ashton, no code, this week)

Done when: Ashton has used a pinned Linear Today view for a week and noted what's missing.

- [ ] Pick March priorities across SRI, Nimbus and Blue Gold; make sure each has issues in Linear
- [ ] Mark each remaining project as main or break (Ops Platform = main)
- [ ] Save a Linear "Today" view (Today label, assigned to me, open) and pin it on the Pixel and the Mac
- [ ] Use it for one week; note what's missing in [open-questions.md](open-questions.md)
- [x] Check whether Linear's Android app has a quick-create home-screen widget: it doesn't ([0006](decisions/0006-cap-swap-follow-up-capture.md))
- [x] Predictit added as a main project in the config (no issues until it lands)

## Phase 1: Today board on the Mac (before 2026-12-23)

Done when: Ashton opens the installed board, sees the Today list in under 2 seconds, checks a task out and in, and finds the time comment on the issue in Linear.

**1a. Spike (do first, half a day at most)**

- [ ] Read the artifacts `guide` (pages, design) and `describe_capabilities`; confirm the desktop capability (floating window, tray icon, hotkey) and the Linear connector tools a page can call
- [x] Throwaway page that lists Today issues through the connector (Ashton checked Linear, 2026-12-10)
- [ ] Open the same artifact link on the Pixel through the Claude app; note whether it reaches Linear
- [ ] If any of this fails, stop and bring it to Ashton before building more

**1b. Board: list, Done, cap** (estimate 3)

- [x] `board/index.html`: one file, no build step. Config block at the top: main projects, cap, status ids
- [x] Today list, checked-out task on top, project tag on each row
- [x] Done tick closes the issue
- [x] Refuse a 6th Today issue; Done issues keep counting; **Pull one more** when every counted issue is Done
- [x] **Swap** a Today task for a Ready issue from the current cycle
- [x] Follow-up section for Blocked and In Review, with **Hide**
- [x] All Linear text shown with `textContent`, never as HTML

**1c. Board: check out and check in** (estimate 2)

- [x] **I'm working on it** sets In Progress and writes the open check-out comment
- [x] Checking out a second issue checks in the first
- [x] **Check in** updates the comment to "Checked out 9:05 – checked in 10:40 (95 min)" and sets Ready or Done
- [x] Reopening the board finds the checked-out issue from Linear, not from local storage

**1e. Desktop-first layout** ([0010](decisions/0010-artifact-is-the-mac-app.md))

- [x] Wide window: Now and Today in the main column; Follow-ups, Quick capture and the break shelf beside it
- [x] Compact mode for Float on top (narrow window shows Now plus the Today list)
- [x] Keyboard: move through rows, check out, check in, Done, focus capture; hover states and tooltips
- [x] Same rules and Linear calls as before; no phone layout work

**1d. Board: capture, Break shelf, install** (estimate 2)

- [x] Quick capture box creates a Backlog issue
- [x] Break shelf lists Ready issues from break projects; picking one checks it out without adding the Today label
- [x] Publish from `board/` with `publish_files` (2026-12-10)
- [ ] Install on the Mac; hotkey shows and hides it (Ashton)
- [ ] The board asks only for: list issues, get issue, save issue, save comment

## Phase 2: Today page in Focus Buddy (phone)

Why: the board is a Claude artifact, so on the Pixel it only opens inside the Claude app. The phone already has Focus Buddy on its home screen, so the Today list goes there ([decision 0009](decisions/0009-phone-today-page-in-focus-buddy.md)). The Mac keeps the artifact board as its app ([0010](decisions/0010-artifact-is-the-mac-app.md)).

Done when: on the Pixel, from the Focus Buddy home-screen icon, Ashton sees the Today list in under 2 seconds, checks a task out, taps Stuck? to start a timer on it, checks it back in, and finds the same time comment in Linear that the Mac board writes. Quick capture works from a long-press shortcut on the icon.

Same rules as the Mac board: "Linear rules" above and decisions [0003](decisions/0003-checkout-state-in-linear.md), [0006](decisions/0006-cap-swap-follow-up-capture.md), [0008](decisions/0008-done-clears-stale-today-labels.md). Linear only: with `TASKS_PROVIDER=notion` the page says Today needs Linear.

**2a. Server: board rules and API** (estimate 3)

- [x] `lib/server/board/rules.ts`: pure functions for the rules (what counts toward 5, the 8:30 pm cut-off, follow-ups, Pull one more allowed, the check-out comment text and parser, project tags). Tests with `node --test`
- [x] Linear provider: read the Today board in as few calls as possible (Today issues by state, Done since the cut-off, checked-out issue and its open comment, current cycle's Ready issues in main projects, break shelf)
- [x] `GET /api/board`: one call returns everything the page shows. Short server cache (10 s), cleared on every write
- [x] `POST /api/board` with an `action`: `checkout`, `checkin` (Ready or Done), `done`, `hide`, `swap`, `pull`, `capture`, `break`. Inputs checked; identifiers limited to team ASH; the Linear key never leaves the server; Linear errors come back as calm, short messages
- [x] Done also closes open sub-issues (reuse `markDone`) and sweeps stale Today labels (0008). Choices in [0011](decisions/0011-board-api-choices.md)

**2b. Today screen** (estimate 3)

- [x] `/today` route behind sign-in, built from the existing screen pieces in `components/screens.tsx` so it looks like the rest of the app (sky header, pastel cards, violet buttons)
- [x] Checked-out card on top: Check in, Done, Stuck?, Swap. **Stuck?** goes straight to the mood picker in the app with that task chosen (no link needed)
- [x] Today list with "n of 5", Done tick, I'm working on it, Swap picker, Pull one more when all are Done
- [x] Follow-ups (Blocked, In Review) with Hide
- [x] Empty, loading and Linear-down states; refresh on focus and after every action

**2c. Capture, Break shelf, getting there** (estimate 2)

- [x] Quick capture box on Today (Backlog issue, no project or label)
- [x] "I need a break" shelf (Ready issues in break projects; picking one checks it out without the Today label)
- [x] A way between Today and the mood picker in both directions
- [x] The app opens on Today: manifest `start_url` is `/today` ([0009](decisions/0009-phone-today-page-in-focus-buddy.md))
- [x] Web app manifest shortcuts: long-press the icon for **Today** and **Capture** (`/today?capture=1` focuses the box)

**2d. Check and ship**

- [x] Opus review and the launch security review on the new routes (2026-12-10)
- [ ] Test on the Pixel: list, check out on the phone and see it on the Mac board (and the other way), Stuck? starts the timer, check in writes the comment, capture from the shortcut
- [ ] The Kindle still starts on the checked-out task

## Phase 3: Timers use the checked-out task (January, this repo)

Done when: with an issue checked out on the board, a timer started from Stuck? or the Kindle shows that issue.

- [x] Linear provider: `getCheckedOut()` returns the Today issue that is In Progress (newest if more than one)
- [x] `/api/today` puts the checked-out issue first for every mode; bypass the 60-second cache for it, or clear it on check-out
- [x] Focus page accepts `?task=ASH-123` and starts on that issue
- [x] Board **Stuck?** opens `https://focus-buddy-lime.vercel.app/?task=ASH-123`
- [x] Kindle: no screen change; it already takes the first task from `/api/today`
- [x] Tests for the provider and the route (`npm test`)
- [ ] Check on the Pixel and the Kindle

## Phase 3b: One screen, timer = check-out (Ashton moved forward, 2026-12-20)

Why: the timer and the task list felt like two apps ([decision 0013](decisions/0013-checkout-and-timer-separate.md)).

Done when: on the Pixel and the Mac, Start on a task asks how he feels, runs the timer in the Now card, and Done or Stop for now leaves the same time comment in Linear; a timer started on one device shows on the other.

- [x] Timer length on the check-out comment; parser and tests in `rules.ts`
- [x] Server: a timer start checks out, Keep going extends, Done and Stop check in (`lib/server/now.ts`); a board write ends a stale phone timer; `/api/board` action `extend`
- [x] Phone: `/` and `/today` are one screen; Now card for every moment; Start sheet with moods and "no timer"; Switch sheet; full-screen focus view with a way back
- [x] Mac board: Start picker, countdown ring, time's-up card that brings the app forward, Stuck? menu, Stop for now
- [ ] Publish the Mac board from `board/` (Ashton's go-ahead)
- [ ] Test on the Pixel, the Mac and the Kindle with a throwaway issue

## Phase 3b: One screen (Ashton moved forward, 2026-12-20)

Why: the timer and the task list felt like two apps ([decision 0013](decisions/0013-checkout-and-timer-separate.md)). They stay separate: check out to work, start a timer when stuck.

Done when: on the Pixel, Ashton checks a task out, starts a timer from its card when stuck, stops it without losing the check-out, and Done on the timer leaves the time comment in Linear.

- [x] `/` and `/today` are one screen; Now card for every moment; timer sheet with moods; Switch sheet; full-screen focus view with a way back
- [x] Done on a timer checks the checked-out task in (Done, time comment); Moved it forward checks it in as Ready
- [x] Mac board's Stuck? link lands on the timer picker for that task
- [ ] Test on the Pixel with a throwaway issue

## Phase 4: 8:30 pm check-in sets the board (no code)

Done when: one Mon–Thu check-in suggests tomorrow's list, adds the Today label after a yes, and closes out a forgotten check-out with the time Ashton gives.

- [ ] Add to the Linear "AI Instructions" document: suggest up to 5 tasks, decide each leftover, add the Today label only after a yes, Friday clears the label
- [ ] Forgotten check-out: ask the finish time and update the open comment
- [ ] Sort Quick capture issues (Backlog, no project) into projects
- [ ] Move enough Backlog issues to Ready in the current cycle's main projects, so Swap and Pull one more have something to pick ([0006](decisions/0006-cap-swap-follow-up-capture.md))
- [ ] Only what the board needs. The rest of the Duet work waits ([decision 0005](decisions/0005-duet-work-deferred.md))

## Before anything goes live

- [x] Run the launch security review (`launch-security-review`) on `board/` and the Phase 3 changes (2026-12-10, passed)

## Later (not planned yet)

- PRD-V2 Duet work: rough-day protection, Waiting On follow-ups, weekly "Your week" page, avoidance offers ([PRD-V2.md](PRD-V2.md), [PLAN-V2.md](PLAN-V2.md))
- Time-per-task report from the check-in comments
- Energy analytics

## Changes to this plan

| Date | Change | Why | Decided by |
| --- | --- | --- | --- |
| 2026-12-10 | The artifact is the Mac app, laid out for desktop (1e); the website is the phone | Ashton ([0010](decisions/0010-artifact-is-the-mac-app.md)) | Ashton |
| 2026-12-10 | Phase 2 is back: a Today page in Focus Buddy for the phone | The artifact only opens inside the Claude app on the Pixel ([0009](decisions/0009-phone-today-page-in-focus-buddy.md)) | Ashton |
| 2026-12-10 | Predictit added; Done clears stale Today labels; Duet keeps Ready stocked (Phase 4) | Ashton's answers ([0008](decisions/0008-done-clears-stale-today-labels.md)) | Ashton |
| 2026-12-10 | Added swap and the follow-up section; Phase 2 to Later | Ashton's answers ([0006](decisions/0006-cap-swap-follow-up-capture.md)) | Ashton |
| 2026-12-10 | Today board becomes the next plan; PRD-V2 Duet work paused | List first is the bigger win; Duet work can wait | Ashton |
