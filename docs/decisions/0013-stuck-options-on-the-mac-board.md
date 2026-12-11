# 0013: Stuck? stays in the Mac app, with three options

Date: 2026-12-10. Status: Accepted. Decided by: Ashton.

## Context
Stuck? on the Mac board opened the Focus Buddy website in a browser. That pulls Ashton out of the desktop app at the moment he is most likely to drift.

## Decision
- Stuck? opens an in-app panel. No external website, no `window.open`.
- The panel, and the side column where the break shelf was, offer three options in this order:
  1. **I need a break:** a 15-minute timer on the board (countdown, +5 min, Cancel). It ends with a soft Web Audio chime and, if allowed, a desktop notification. The end time is kept in local storage so a reload keeps the timer. The break shelf stays under it as "Or do something lighter".
  2. **Talk it through:** opens a new Claude chat with a ready prompt (task title and id) through the Claude desktop deep link `claude://claude.ai/new?q=...`, and copies the prompt to the clipboard as a fallback.
  3. **Moved it forward:** checks the task in (closes the check-out comment as check-in does) and sets it to **Blocked**. It keeps the Today label, so it shows in Follow-ups and stops counting toward the 5 ([0006](0006-cap-swap-follow-up-capture.md)).
- They act on the checked-out task, else on the selected row. With neither, Talk it through and Moved it forward are disabled; I need a break always works.
- Keys: `b`, `t`, `m`.
- The phone Today page doesn't have these yet (IMPROVEMENTS I9).

## Why
Staying in one app keeps the momentum. A road block is progress, not a failure, so it gets its own honest status instead of Ready.

## Alternatives rejected
- Keep the Focus Buddy link: leaves the app.
- Talk it through inside the board with the `sample` capability: Ashton asked to go to Claude; a full chat suits talking it through better.
- Moved it forward back to Ready: hides that the task is waiting on something.

## Consequences
- The `notifications` permission is added to the page's manifest tag. The artifact's declaration doesn't change (`desktop: {}` already covers it).
- The deep link and the notification can only be checked in the installed app.
- Break timer state is per device (local storage), which is fine for a break.
