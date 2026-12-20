# Focus Buddy: improvements

Updated: 2026-12-20

Known weaknesses and things worth doing better. Add a row whenever a change accepts a weakness. Tick rows when fixed; never delete them.

| Done | ID | What | Why it is like this | Better fix | When | Source |
| --- | --- | --- | --- | --- | --- | --- |
| [ ] | I1 | Check-out time is parsed from a Linear comment | Keeps Linear the only store ([0003](decisions/0003-checkout-state-in-linear.md)) | A tolerant parser that skips hand-edited comments; or a custom field if Linear adds one | Later | 2026-12-10 plan |
| [ ] | I2 | Kindle polls `/api/state` every 5 s (about 17k requests a day) | Simple sync with the phone | Longer interval when no timer runs | Later | [KINDLE.md](KINDLE.md) |
| [ ] | I3 | Check-in sets the status before editing the time comment | Either order leaves something open if the second call fails | If the comment edit fails, retry it, or show "Check-in time not saved" with a Retry button | Later | Board review 2026-12-10 |
| [ ] | I4 | `npm audit --omit=dev`: 1 critical (cross-spawn, Windows-only) and 4 moderate (minimatch), all existing | Not from the board work | `npm audit fix` in its own PR | Later | Security review 2026-12-10 |
| [ ] | I5 | The board rules exist twice: the Mac artifact and the phone `/today` page | The artifact talks to Linear through the connector; the phone page through the server | Keep the rules module and the artifact in step; a shared test list of rule cases both must pass | Accepted ([0010](decisions/0010-artifact-is-the-mac-app.md)) | [0009](decisions/0009-phone-today-page-in-focus-buddy.md) |
| [ ] | I6 | `/api/board`'s 10 s cache and write queue are per server instance | Module memory; one user, and every POST returns a fresh board | A shared cache (or none) and a Linear-side guard if two instances ever write at once | Later | Today page review 2026-12-10 |
| [ ] | I7 | `/api/board` reports any failed issue lookup as "Couldn't find that issue." even when Linear is down | Linear's not-found and network errors aren't told apart | Map Linear's not-found error only; others get "Linear didn't answer" | Later | Today page review 2026-12-10 |
| [ ] | I8 | No Content-Security-Policy, HSTS or frame-ancestors headers in `next.config.ts` | Existing app setting, not from the Today page | Add `headers()` in `next.config.ts` | Before launch | Security review 2026-12-10 |
| [ ] | I9 | A timer started on the Mac board sends no phone notification | The artifact can't reach Focus Buddy's server ([0004](decisions/0004-timers-use-checked-out-issue.md)); the installed app comes forward at time's up instead | The phone page (or a cron) creates a session for a Linear timer it finds with none | Later | [0013](decisions/0013-checkout-and-timer-separate.md) |
| [ ] | I10 | Checking in on the Mac doesn't end a running phone timer until the phone's next board action; its notification can still come | Reading Linear on every `/api/state` poll would slow the Kindle; a failed check-out at start would look the same as a Mac check-in | Store whether the start's check-out saved on the session, then reconcile on `/api/board` GET | Later | [0013](decisions/0013-checkout-and-timer-separate.md) |
| [ ] | I11 | Timer lengths exist twice: Focus Buddy Settings and the Mac board's `CONFIG.TIMERS` | The artifact can't read Settings | Write the lengths into a Linear document both read | Later | [0013](decisions/0013-checkout-and-timer-separate.md) |
| [ ] | I12 | Starting a timer from the Kindle now waits on Linear writes (check-out) before it answers | Timer = check-out (0013); writes are best-effort but not backgrounded | Run the check-out after the response (`after()`) | Later | [0013](decisions/0013-checkout-and-timer-separate.md) |
| [ ] | I9 | The Mac board doesn't show a timer running on the phone or Kindle | Timers live in Focus Buddy's database; the artifact only reads Linear ([0004](decisions/0004-timers-use-checked-out-issue.md), [0013](decisions/0013-checkout-and-timer-separate.md)) | Write the timer's end on the check-out comment for the board to read | Later | [0013](decisions/0013-checkout-and-timer-separate.md) |
