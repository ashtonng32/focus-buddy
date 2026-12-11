# 0008: Done clears stale Today labels; 8:30 pm cut-off

Date: 2026-12-10. Status: Accepted. Decided by: Ashton.

## Context
Old Done issues kept the Today label for weeks and filled the cap ("9 of 5"). The board already counts a Done Today issue only if it was finished since the last 8:30 pm.

## Decision
- The 8:30 pm cut-off stays: Done issues count toward the 5 from the last 8:30 pm check-in.
- Every Done on the board (the row tick, or Done on the checked-out task) also removes the Today label from Done issues finished before the last 8:30 pm.
- The 8 stale ones (ASH-5, 6, 7, 10, 76, 77, 113, 114) were cleared by hand on 2026-12-10.
- Parking (0007): leave it. The checked-out task still comes first after a Switch.

## Why
Cleanup happens as part of normal use, with no extra step, and today's Done issues keep counting until the check-in.

## Alternatives rejected
- Done removes the label at once: the board could no longer count today's Done issues toward the 5.
- Only the 8:30 pm check-in clears labels: needs Duet, which is paused.

## Consequences
Each Done makes one extra Linear read, plus one write per stale issue.
