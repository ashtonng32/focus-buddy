# 0013: Check-out and timer stay separate, on one screen

Date: 2026-12-20. Status: Accepted. Decided by: Ashton (keep them separate); details marked agent are provisional.

## Context
The timer (mood picker, Supabase sessions) and the Today board (Linear) felt like two apps: two home screens, and "check in" meant two things. A first pass made starting a timer the same as checking out. Ashton reversed that the same day: he checks a task out and works on it, and reaches for a timer only when he gets stuck or unmotivated.

## Decision
- **Check-out and timer are separate** (Ashton). "I'm working on it" checks a task out, no timer. The checked-out card offers **Start a timer** (and I'm stuck offers it first). Stopping the timer leaves the task checked out. Linear stores no timer.
- **One phone screen** (agent): `/` and `/today` are the same page. A Now card on top changes with the moment: nothing checked out, checked out, timer, time's up, break, stuck, talk it through, back to it, done. The full-screen focus view is one tap away and comes back to Today. The mood-first start screen and the separate Done, Stuck, Back-to-task and Talk screens are gone.
- **Where they meet** (agent): Done on a timer for the checked-out task checks it in as Done with the time comment (before, it only set Done and left the check-out comment open). Moved it forward checks it in as Ready before it leaves Today.
- **Words** (agent): "Check in" is only for the task; the timer's button is "Stop the timer".
- **Mac board unchanged** at the time. Superseded the same day by [0014](0014-mac-board-focus-timer.md): the Mac app has its own timer under Stuck?. The phone still opens the timer picker for `?task=ASH-123`.

## Why
Ashton works checked out most of the time; the timer is a tool for getting unstuck, not the way to start work.

## Alternatives rejected
- Starting a timer checks the task out (first pass, 2026-12-20): Ashton wants to work without a timer running.

## Consequences
- The Mac board doesn't show a phone timer (IMPROVEMENTS I9).
