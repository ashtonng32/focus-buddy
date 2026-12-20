# Today board (Phase 1)

Source for the Today board, a Claude artifact installed as a Mac app ([decision 0002](../docs/decisions/0002-board-source-in-repo.md)).
`index.html` is one self-contained file, no build step. Phase 1b-1e built; the 1e desktop layout is not published yet.

- Artifact slug: `7ba149b2-86c1-4fde-963f-c0010dec73bf`
- URL: https://claude.ai/artifact/GGT3fpAuVLnvwaywDkB2Qe (private to the owner; sign-in required)
- Live version after spike publish + declare: `1796947428-c799`

## Republish

1. `get_artifact` with the slug to read the current `version`.
2. `publish_files` with `slug`, `base_version` = that version, files `[{as: "index.html", path: "/Users/ashton/Claude/focus-buddy/board/index.html"}]`.
3. Capabilities stay declared across republishes. Changing them: `read_declaration`, then `declare_capabilities` (whole declaration, with the live `base_version`).
4. Commit the change here.

## Declared capabilities

- `mcp`: server `Linear`, tools `list_issues`, `get_issue`, `save_issue`, `list_comments`, `save_comment`, `list_cycles`
- `desktop`: `{}`. Permissions are in the page's `claude-artifacts-manifest` tag: `overlay`, `shortcuts`, `menu-bar`
- `ui`: `{claims: "all"}`

Installing as a desktop app is done by the user from the Claude desktop app ("Install as app"). The page also shows an Install button when `install.state()` is `"available"`.

## What each control does (Linear writes)

All calls are on the `Linear` connector with `cache: false`. Reads: `list_issues`, `list_comments`, `list_cycles`.

| Control | Writes |
| --- | --- |
| Done tick | `save_issue {id, state: "Done"}` (on the checked-out task it checks in as Done) |
| Start (Low, Motivated, Flow, or no timer) | checks in any other checked-out task first; `save_issue {id, state: "In Progress"}`; `save_comment {issueId, body: "Checked out Dec 14 9:05 am · Steady timer, 50 min"}` (no tail without a timer). On the task already checked out: `save_comment {id: commentId}` with the new length ([0013](../docs/decisions/0013-timer-is-checkout.md)) |
| Keep going (time's up) | `save_comment {id: commentId}`: the length becomes time so far + `CONFIG.TIMERS.keepGoing` |
| Stop for now / Done | `save_issue {id, state: "Ready" or "Done"}`; `save_comment {id: commentId, body: "Checked out 9:05 - checked in 10:40 (95 min)"}` |
| Stuck? | menu, no write: Talk it through (claude.ai link with a prompt), a break (opens the shelf), Swap |
| Hide (follow-ups) | `save_issue {id, removeLabels: ["Today"]}` |
| Pull one more | shown when every main Today issue is Done: `save_issue {id, addLabels: ["Today"]}` on the first Ready issue in the current cycle (main project, no Today label). Exempt from the cap of 5 |
| Swap | picker of Ready cycle issues; checks the old one in if checked out; `save_issue {id: old, removeLabels: ["Today"], state: "Ready" if it was In Progress}`; `save_issue {id: new, addLabels: ["Today"]}` |
| Add (quick capture) | `save_issue {team: "ASH", title, assignee: "me", state: "Backlog"}` |
| I need a break shelf | lists Ready issues in non-main projects without Today; picking one is a check-out (no label change) |
| Float on top (installed app only) | window `frameless + alwaysOnTop`, global shortcut Alt+Shift+T show/hide, menu bar item "Today" |

## Layout ([0010](../docs/decisions/0010-artifact-is-the-mac-app.md))

- **Wide (window 760px or more):** slim sky band (title, date, "n of 5", `?`, Float/Install). Main column: the Now card, then Today as single-line rows (tick, title, id, project pill); a row's actions show on hover, focus or selection. Side column (320px): Follow-ups, Quick capture, I need a break, Diagnostics. Content up to 1100px, centred.
- **Compact (under 760px, what Float on top gives):** Now and Today only; small Capture / Follow-ups / Break toggles open one side panel at a time. A row's actions show when it is selected.
- Float on top resizes the window to 420 x 720 at the top right with `window.place` (no reload); Unfloat puts it back to 1180 x 820, centred. `setOptions` is only ever called with the same `FLOAT` options, or `{}`.

## Keyboard (only when focus isn't in a text field; no Cmd, Ctrl or Alt chords)

| Key | Does |
| --- | --- |
| Up/Down or j/k | Move the selected row (Today, then Follow-ups) |
| Enter | Start on the selected row (pick a timer) |
| d | Done on the selected row (with nothing selected: the checked-out task) |
| c | Stop for now on the checked-out task (Ready) |
| g | Keep going, when time's up |
| s | Swap the selected row (with nothing selected: the checked-out task) |
| n or / | Jump to Quick capture |
| h | Hide the selected follow-up |
| ? | Shortcut sheet |
| Esc | Close pickers and the sheet; leave the capture box |

Alt+Shift+T (global) shows or hides the app. Cmd+R reloads safely: everything comes back from Linear.

On load the checked-out task is found in Linear: an In Progress issue whose newest comment starts "Checked out" and has no "checked in". Comments it can't read are skipped. Nothing is kept in local storage except the Float on/off choice.

## Timers ([0013](../docs/decisions/0013-timer-is-checkout.md))

Timer lengths are in `CONFIG.TIMERS` (Low 10, Motivated 50, Flow 90, Keep going 30); keep them in step with Focus Buddy's Settings. The Now card counts down from the check-out comment, every second, also while hidden; at time's up it turns into "That's time" and calls `window.show()` once in the installed app.
