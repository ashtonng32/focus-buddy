# 0014: Three "stuck" options on the phone Today page

Date: 2026-12-10. Status: Accepted. Decided by: Ashton (the options and their order). Details marked agent are provisional. Mirrors the Mac board's decision 0013.

## Context
When Ashton is stuck on a task, the phone only offered Stuck? (the mood picker) and the break shelf. The Mac board is getting three clearer options, and the phone should match.

## Decision
In this order, as a group on Today and in a bottom sheet opened by the checked-out card's **Stuck?**:
1. **I need a break:** a 15-minute timer on the Today page (big countdown, Cancel, +5 min). At the end: a gentle chime (Web Audio, started from the button's tap) and a vibration. The end time is stored in localStorage so the break survives closing the app; if it ended while closed, the page calmly says "Break's over". The old shelf of lighter Ready tasks stays as "or do something lighter" under the button.
2. **Talk it through:** opens the Claude Android app (intent link with web fallback) with a prompt that includes the task title and id; the text is also copied to the clipboard as backup. New `talkPrompt` in `lib/claude-link.ts`; `stuckPrompt` is unchanged.
3. **Moved it forward** ("I did all I could but ran into a road block"): new `/api/board` action `block`. With no id it checks in the checked-out issue exactly like check-in (comment edited to "Checked out 9:05 am – checked in 10:40 am (95 min)") and sets the state to Blocked. With `{id}` it sets Blocked on a Today row (no comment to edit). The Today label stays, so it becomes a follow-up and stops counting toward the cap (0006). Message: "Moved forward. It's in Follow-ups."
- The sheet also has a quieter "Start a focus timer instead", which keeps the old Stuck? behaviour (`/?task=ASH-123`).
- Talk it through and Moved it forward need a task: the checked-out one. With none they are disabled, with a short hint (agent).
- Blocked state id comes from `LINEAR_BLOCKED_STATE_ID`, default `411cac64-fb1a-410f-902d-6dfc18d8e39f`. Same auth (cookie only, 0012), validation, write queue and cache clearing as the other actions.

## Why
Stuck has three different needs: rest, thinking help, and "I got as far as I can". Each should be one tap.

## Alternatives rejected
- Break timer in Linear or on the server: it is personal to the device and needs no sync.
- Moved it forward as Ready: it would keep taking a Today slot with nothing Ashton can do.

## Consequences
The break end time is per device. Audio needs the first tap on the phone to allow it; if the app is in the background at the end, the chime may not play (the vibration and screen still show it). Rules are in two places again (IMPROVEMENTS I5). The `block` write was not exercised against live Linear (no writes allowed).
