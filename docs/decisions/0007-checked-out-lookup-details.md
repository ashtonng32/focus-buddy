# 0007: How the checked-out lookup works

Date: 2026-12-10. Status: Provisional (agent). Decided by: agent.

## Context
Phase 3 of the Today board plan ([0003](0003-checkout-state-in-linear.md), [0004](0004-timers-use-checked-out-issue.md)) needed a few choices the plan left open.

## Decision
- **Checked out = In Progress, assigned to the API key's owner, newest update wins.** It must also have the Today label or sit outside the main projects (`LINEAR_MAIN_PROJECTS`, default SRI, Nimbus, Blue Gold, Ops Platform), matching decision 0003: Break shelf check-outs count, but a main-project issue someone else moved to In Progress doesn't.
- **No cache.** One small Linear query per `/api/today` call, so a new check-out shows at once. If it fails, the normal Today list still returns.
- **The In Progress state id** is a default in code, overridable with `LINEAR_IN_PROGRESS_STATE_ID`.
- **`?task=ASH-123`** is read once by the Focus page, removed from the URL, and sent to `/api/today?task=`. That issue goes first, then the checked-out one. Unknown, malformed or finished (Done, Canceled, Duplicate) identifiers are ignored.
- **Parking.** The 3-hour "parked" skip does not hide the checked-out issue. The client's own skips (Different task) do.
- **Tests** use `node --test` (no new dependencies). `tsconfig` allows `.ts` import extensions so Node can load the Linear provider.

## Why
Simple, no new dependency, and the Kindle and phone need no changes.

## Alternatives rejected
- A short cache: a stale check-out is the exact bug 0004 warns about.
- Requiring the Today label for every issue: would hide Break shelf check-outs.
- Any In Progress issue: would pick up main-project work started outside the board (PM review, 2026-12-10).

## Consequences
Every Today request adds one Linear call. Another In Progress issue assigned to Ashton outside the board's flow would be picked up as checked out.
