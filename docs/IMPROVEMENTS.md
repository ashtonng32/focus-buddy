# Focus Buddy: improvements

Updated: 2026-12-10

Known weaknesses and things worth doing better. Add a row whenever a change accepts a weakness. Tick rows when fixed; never delete them.

| Done | ID | What | Why it is like this | Better fix | When | Source |
| --- | --- | --- | --- | --- | --- | --- |
| [ ] | I1 | Check-out time is parsed from a Linear comment | Keeps Linear the only store ([0003](decisions/0003-checkout-state-in-linear.md)) | A tolerant parser that skips hand-edited comments; or a custom field if Linear adds one | Later | 2026-12-10 plan |
| [ ] | I2 | Kindle polls `/api/state` every 5 s (about 17k requests a day) | Simple sync with the phone | Longer interval when no timer runs | Later | [KINDLE.md](KINDLE.md) |
| [ ] | I3 | Check-in sets the status before editing the time comment | Either order leaves something open if the second call fails | If the comment edit fails, retry it, or show "Check-in time not saved" with a Retry button | Later | Board review 2026-12-10 |
| [ ] | I4 | `npm audit --omit=dev`: 1 critical (cross-spawn, Windows-only) and 4 moderate (minimatch), all existing | Not from the board work | `npm audit fix` in its own PR | Later | Security review 2026-12-10 |
| [ ] | I5 | The board rules exist twice: the Mac artifact and the phone `/today` page | The artifact talks to Linear through the connector; the phone page through the server | Keep the rules module and the artifact in step; a shared test list of rule cases both must pass | Accepted ([0010](decisions/0010-artifact-is-the-mac-app.md)) | [0009](decisions/0009-phone-today-page-in-focus-buddy.md) |
