# 0014: The Mac app is Focus Buddy, with its own focus timer under Stuck?

Date: 2026-12-20. Status: Accepted. Decided by: Ashton (name, timer in Stuck?, kept separate from check-out); details marked agent are provisional.

## Context
The installed Mac app was called "Today board". Ashton wants it called Focus Buddy. Its Stuck? menu had a break, Talk it through and Moved it forward, but no way to start a timer for the task, which is what he reaches for when he's stuck or unmotivated ([0013](0013-checkout-and-timer-separate.md)).

## Decision
- **Name** (Ashton): the artifact, window title, header, menu-bar item and tooltip say Focus Buddy. The menu-bar title is "Focus".
- **Start a timer is the first Stuck? option** (Ashton), on the checked-out task or else the selected row. Key `f`.
- **The earlier timer look** (Ashton liked it): a mood picker (Low 10, Motivated 50, Flow 90; keys 1 2 3), a countdown ring above the Now card, and a time's-up card with Keep going (+30), Done and Stop the timer. At time's up it chimes, sends a notification if allowed and brings the window forward (agent).
- **Separate from check-out** (Ashton): starting or stopping the timer writes nothing to Linear and leaves the check-out as it is. Only Done on the time's-up card writes: it checks the task in as Done when it's the checked-out task, else sets it Done.
- **Stored in local storage** (agent), like the break timer, so it survives a reload. A timer more than 12 hours past its end is dropped. A break replaces a focus timer and the other way round: one clock at a time.

## Why
One place to get unstuck, without the timer becoming the way work starts.

## Alternatives rejected
- Store the timer on the Linear check-out comment so the phone sees it: ties timer to check-out again, which Ashton reversed in 0013.
- Open the phone's timer picker from Stuck? (the old link): leaves the Mac app for a phone page.

## Consequences
- The Mac timer and the phone/Kindle timers don't see each other (IMPROVEMENTS I13), and the Mac timer sends no phone notification (I9).
- Timer lengths are set twice (I11).
