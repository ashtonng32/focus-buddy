# 0003: Check-out state lives in Linear

Date: 2026-12-10. Status: Provisional (agent). Decided by: agent.

## Context
Check-in needs the check-out time, and the board can be open on the Mac, the phone and (for timers) read by Focus Buddy. Local storage would not sync.

## Decision
- Checked out = the issue is In Progress and has the Today label (Break shelf issues: In Progress, no label).
- Check out adds one comment on the issue: "Checked out Dec 14 9:05". Check in edits that same comment to "Checked out 9:05 – checked in 10:40 (95 min)".
- The board finds the open comment on load by its "Checked out" prefix with no "checked in".

## Why
Linear stays the one source of truth; every device sees the same state, and the 8:30 pm check-in can find a forgotten check-out.

## Alternatives rejected
- Browser local storage: per device.
- A Supabase table: the board would need Focus Buddy credentials.
- Linear's `startedAt`: set only the first time an issue starts.

## Consequences
Hand-editing the comment can confuse the parser; the board must skip what it can't read (see IMPROVEMENTS I1).
