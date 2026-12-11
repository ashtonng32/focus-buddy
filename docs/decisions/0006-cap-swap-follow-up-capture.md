# 0006: Cap, swap, follow-ups, Predictit and phone capture

Date: 2026-12-10. Status: Accepted. Decided by: Ashton (the three agent parts confirmed 2026-12-10).

## Context
Answers to the open questions on the first Today board plan.

## Decision
- **Cap:** once 5 issues are on Today, a 6th can't be added. Done issues keep counting until the 8:30 pm check-in. **Pull one more** appears only when every counted Today issue is Done (for example, all done by 2 pm with hours left).
- **Swap:** if something comes up and a Today task can't be worked on, Ashton can swap it for another. The swapped-out issue loses the Today label and goes back to Ready; the new one gets the label. The count stays at 5 or below.
- **Follow-ups:** Today issues in Blocked or In Review show on the board as things to follow up on. A **Hide** action takes one off the board.
- **Predictit** is a main project in the board and server config now; it just has no issues until it lands.
- **Phone capture:** Linear has no Android quick-create widget. Quick capture lives on the board; mobile capture waits until it's needed.

Proposed by the agent, confirmed by Ashton:
- **Hide** removes the Today label and leaves the status alone, the same way Waiting On already works. So it also leaves the timer app.
- **Follow-up issues sit in their own section and don't count toward the 5**, and they don't stop Pull one more. Otherwise one Blocked issue would stop Pull one more for the day.
- **Swap picks** from Ready issues in the current cycle from main projects, like Pull one more.

## Why
The board needs room for real days: a blocked task shouldn't hold a slot, and finishing early should give more work.

## Alternatives rejected
- Hide on this device only: the board stores nothing, so it would come back on the phone.
- A `/capture` page in Focus Buddy now: not needed yet.

## Consequences
Phase 2 (Pixel capture) moves to Later. Supersedes the "cap" line of [0001](0001-today-board-scope.md) only where it adds swap.
