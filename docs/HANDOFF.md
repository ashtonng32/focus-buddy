# Handoff

**Updated:** 2026-12-20

## Where things stand

- Live on main: Phase 1 Mac board (artifact, desktop-first layout, keyboard), Phase 3 (timers start on the checked-out task), Phase 2 phone Today page (`/today`, the app opens there, long-press Today and Capture shortcuts).
- Mac board: https://claude.ai/artifact/GGT3fpAuVLnvwaywDkB2Qe (Ashton confirmed it reaches Linear).
- Both boards follow the same rules (0003, 0006, 0008, 0011); the rules live twice on purpose (0010, IMPROVEMENTS I5).
- Phone page reads were checked against live Linear; its writes and the Mac app's desktop features have not been tried yet.

## Latest: one screen, timer = check-out (branch `claude/ecstatic-bell-a7922v`)

- [0013](decisions/0013-checkout-and-timer-separate.md): starting a timer checks the task out; Done and Stop for now check it in with the time comment. The timer length rides on the check-out comment, so both boards show the same clock.
- Phone: `/` and `/today` are one screen. Now card on top (timer, time's up, break, stuck, done), Start on every task. Design preview: `/preview?s=timer` (also `timeup`, `checkedout`, `stuck`, `done`, `back`, `break`, `start`, `switch`, `notion`) with `DEV_PREVIEW=1`.
- Mac board: Start picker, countdown, time's-up card, Stuck? menu. Not published to the artifact yet.
- Checked with mocked APIs and a stubbed connector only; no live Linear writes yet.

## Latest: one phone screen (branch `claude/ecstatic-bell-a7922v`)

- [0013](decisions/0013-checkout-and-timer-separate.md): check-out and timer stay separate. Check a task out to work; the checked-out card has Start a timer for when he's stuck. Done on a timer checks the task in.
- `/` and `/today` are one screen with a Now card on top. Design preview: `/preview?s=checkedout` (also `timer`, `timeup`, `stuck`, `stuck-co`, `done`, `back`, `break`, `start`, `switch`, `notion`) with `DEV_PREVIEW=1`.
- Mac board unchanged. Checked with mocked APIs only; no live Linear writes yet.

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
