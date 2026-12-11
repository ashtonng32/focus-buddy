# Handoff

**Updated:** 2026-12-10

## Where things stand

- Live on main: Phase 1 Mac board (artifact, desktop-first layout, keyboard), Phase 3 (timers start on the checked-out task), Phase 2 phone Today page (`/today`, the app opens there, long-press Today and Capture shortcuts).
- Mac board: https://claude.ai/artifact/GGT3fpAuVLnvwaywDkB2Qe (Ashton confirmed it reaches Linear).
- Both boards follow the same rules (0003, 0006, 0008, 0011); the rules live twice on purpose (0010, IMPROVEMENTS I5).
- Phone page reads were checked against live Linear; its writes and the Mac app's desktop features have not been tried yet.

## Stopped here (2026-12-10, 5-hour usage limit at 99%)

Stuck options (Ashton's request: full titles, Stuck stays in-app, I need a break 15-min timer, Talk it through, Moved it forward = Blocked) are built but not reviewed, published or merged:
- Mac board: branch `board/stuck-panel` (3e309d1), decision 0013. Next: review, republish artifact 7ba149b2-86c1-4fde-963f-c0010dec73bf, PR.
- Phone: branch `phone/stuck-options` (c274bb0), new POST action `block`, decision 0014. Next: Opus review + security check of `block`, PR.
- Then: DEV-PLAN Phase 1f/2e items; drop the IMPROVEMENTS row saying the phone lacks these options; resolve DEV-PLAN conflicts between the two branches.

## Next step

Ashton:
1. On the Pixel, refresh or reinstall Focus Buddy so it opens on Today; try check out, check in, Done, Swap, Hide and capture (also the long-press Capture shortcut) on a throwaway issue.
2. Check out on the phone and see it on the Mac board, and the other way round; start a timer on the Kindle and see the checked-out task.
3. Install the Mac board; try Float on top, the window sizing, the menu-bar item and Alt+Shift+T.

Then: Phase 4 (8:30 pm check-in sets the board and keeps Ready stocked) when Duet work restarts. Before any wider launch: IMPROVEMENTS I8 (security headers).

## Do not touch

- PRD-V2 Duet work ([decision 0005](decisions/0005-duet-work-deferred.md)) and Phase 4 until Ashton restarts it.
- The Kindle screen.
- Notion code: still the fallback behind `TASKS_PROVIDER`.
