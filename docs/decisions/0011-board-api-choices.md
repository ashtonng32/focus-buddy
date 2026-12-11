# 0011: Board API choices (Phase 2a)

Date: 2026-12-10. Status: Provisional (agent). Decided by: agent.

## Context
The phone Today page needs a server half ([0009](0009-phone-today-page-in-focus-buddy.md)) that follows the Mac board's rules ([0003](0003-checkout-state-in-linear.md), [0006](0006-cap-swap-follow-up-capture.md), [0008](0008-done-clears-stale-today-labels.md)).

## Decision
- **Rules in `lib/server/board/rules.ts`** (pure, tested), Linear calls in `lib/server/board/linear.ts`, one route `/api/board`.
- **One request for the board**: open Today, Done since the cut-off, and In Progress issues with their comments. Swap list and break shelf load on demand (`?part=swap|break`).
- **Checked out = In Progress, mine, and the newest "Checked out" comment is still open** (newest issue wins), as the Mac board. No Today-label or hidden-project filter (review 2026-12-10). An In Progress issue with no comment shows as a normal row. Differs from `getCheckedOut()` (0007), which needs no comment; timers still use that.
- **`today` leaves out the checked-out issue** (it sits on top); `count` and `canPull` include it. `checkedOut.onToday` tells the page whether to offer Swap.
- **Check in as Done also closes open sub-issues** (through `markDone`). The Mac board's check-in only set the one issue Done. Plan item 2a asks for the sub-issue close.
- **Writes use uuids**, found by one lookup per identifier; labels use `issueAddLabel` and `issueRemoveLabel` only.
- **Swap checks the new issue** is Ready, in a main project and not already on Today. **Break** checks the issue is in a project that isn't main. **Check out** needs the Today label or a non-main project (0007).
- **Pull one more** needs `canPull` and ignores the cap; `canAdd` exists in the rules but no action uses it, since nothing else adds to Today.
- **Every POST returns the fresh board**, so the page needs no second call. Cache: 10 seconds, cleared before and after every write, and also clears the `/api/today` Today cache.
- ~~**Auth is `authedDb()`**, which also accepts the Kindle bearer token.~~ Superseded by [0012](0012-board-api-cookie-only.md).

## Why
Same behaviour as the Mac board, fewer Linear calls, and no Linear text or key reaches the phone.

## Alternatives rejected
- Passing Linear identifiers straight to mutations: untested, so the uuid lookup was chosen.
- A cap check on Pull one more: the board exempts it.

## Consequences
Only the first comments page (50) of each In Progress issue is read. Comment ordering and label writes were not exercised against live Linear (no writes allowed); see HANDOFF.
