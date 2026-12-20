# Focus Buddy for Mac (the Today board)

Source for the Mac app, a Claude artifact installed as a desktop app and titled Focus Buddy ([0014](../docs/decisions/0014-mac-board-focus-timer.md)) ([decision 0002](../docs/decisions/0002-board-source-in-repo.md)).
`index.html` is one self-contained file, no build step. This file is what is live: edit here, then republish.

- Artifact slug: `7ba149b2-86c1-4fde-963f-c0010dec73bf`
- URL: https://claude.ai/artifact/GGT3fpAuVLnvwaywDkB2Qe (private to the owner; sign-in required)
- Live version: `1797800753-d0b3` (2026-12-20, project pills on quick capture)

## Renaming the installed app

The installed app takes its name from the page's `<title>` when it is installed, and keeps it. After a rename, remove the old app and choose Install as app again.

## Republish

1. `get_artifact` with the slug to read the current `version`.
2. `publish_files` with `slug`, `base_version` = that version, files `[{as: "index.html", path: "/Users/ashton/Claude/focus-buddy/board/index.html"}]`.
3. Capabilities stay declared across republishes. Changing them: `read_declaration`, then `declare_capabilities` (whole declaration, with the live `base_version`).
4. Commit the change here.

## Declared capabilities

- `mcp`: server `Linear`, tools `list_issues`, `get_issue`, `save_issue`, `list_comments`, `save_comment`, `list_cycles`
- `desktop`: `{}`. Permissions are in the page's `claude-artifacts-manifest` tag: `overlay`, `shortcuts`, `menu-bar`, `notifications`
- `ui`: `{claims: "all"}`

Installing as a desktop app is done by the user from the Claude desktop app ("Install as app"). The page also shows an Install button when `install.state()` is `"available"`.

## What each control does (Linear writes)

All calls are on the `Linear` connector with `cache: false`. Reads: `list_issues`, `list_comments`, `list_cycles`.

| Control | Writes |
| --- | --- |
| Done tick | `save_issue {id, state: "Done"}` (on the checked-out task it checks in as Done) |
| I'm working on it | checks in any other checked-out task first; `save_issue {id, state: "In Progress"}`; `save_comment {issueId, body: "Checked out Dec 14 9:05 am"}` |
| Check in / Done | `save_issue {id, state: "Ready" or "Done"}`; `save_comment {id: commentId, body: "Checked out 9:05 - checked in 10:40 (95 min)"}` |
| Stuck? > Start a timer | mood picker (10, 50 or 90 min), ring, time's-up card. No write; local storage `focusTimer` |
| Time's up > Keep going / Stop the timer | no write |
| Time's up > Done | same as Done: checks in as Done if it's the checked-out task, else `save_issue {id, state: "Done"}` |
| Stuck? > I need a break | 15-minute timer in local storage `breakEnd`, chime. No write |
| Stuck? > Talk it through | opens Claude with a prompt (`claude://` link) and copies it. No write |
| Stuck? > Moved it forward | checks in as Blocked (or `save_issue {id, state: "Blocked"}`) |
| Hide (follow-ups) | `save_issue {id, removeLabels: ["Today"]}` |
| Pull one more | shown when every main Today issue is Done: `save_issue {id, addLabels: ["Today"]}` on the first Ready issue in the current cycle (main project, no Today label). Exempt from the cap of 5 |
| Swap | picker of Ready cycle issues; checks the old one in if checked out; `save_issue {id: old, removeLabels: ["Today"], state: "Ready" if it was In Progress}`; `save_issue {id: new, addLabels: ["Today"]}` |
| Add (quick capture) | `save_issue {team: "ASH", title, assignee: "me", state: "Backlog", project}`; `project` only when a pill from `CONFIG.CAPTURE_PROJECTS` is picked (default No project) |
| Or do something lighter (in Stuck?) | lists Ready issues in non-main projects without Today; picking one is a check-out (no label change) |
| Float on top (installed app only) | window `frameless + alwaysOnTop`, global shortcut Alt+Shift+T show/hide, menu bar item "Focus" |

## Layout ([0010](../docs/decisions/0010-artifact-is-the-mac-app.md))

- **Wide (window 760px or more):** slim sky band (title, date, "n of 5", `?`, Float/Install). Main column: the Now card, then Today as single-line rows (tick, title, id, project pill); a row's actions show on hover, focus or selection. Above the Now card: the focus timer or break, when one runs. Side column (320px): Follow-ups, Quick capture, Stuck?, Diagnostics. Content up to 1100px, centred.
- **Compact (under 760px, what Float on top gives):** Now and Today only; small Capture / Follow-ups / Stuck? toggles open one side panel at a time. A row's actions show when it is selected.
- Float on top resizes the window to 420 x 720 at the top right with `window.place` (no reload); Unfloat puts it back to 1180 x 820, centred. `setOptions` is only ever called with the same `FLOAT` options, or `{}`.

## Keyboard (only when focus isn't in a text field; no Cmd, Ctrl or Alt chords)

| Key | Does |
| --- | --- |
| Up/Down or j/k | Move the selected row (Today, then Follow-ups) |
| Enter | I'm working on it on the selected row |
| d | Done on the selected row (with nothing selected: the checked-out task) |
| c | Check in the checked-out task (Ready) |
| s | Swap the selected row (with nothing selected: the checked-out task) |
| n or / | Jump to Quick capture |
| h | Hide the selected follow-up |
| f, then 1 2 3 | Start a timer (10, 50 or 90 min) for the checked-out or selected task |
| b / t / m | Break, Talk it through, Moved it forward |
| ? | Shortcut sheet |
| Esc | Close pickers and the sheet; leave the capture box |

Alt+Shift+T (global) shows or hides the app. Cmd+R reloads safely: everything comes back from Linear.

On load the checked-out task is found in Linear: an In Progress issue whose newest comment starts "Checked out" and has no "checked in". Comments it can't read are skipped. Local storage keeps only the Float on/off choice and the two timers.
