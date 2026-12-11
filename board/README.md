# Today board (Phase 1)

Source for the Today board, a Claude artifact installed as a Mac app ([decision 0002](../docs/decisions/0002-board-source-in-repo.md)).
`index.html` is one self-contained file, no build step. Phase 1b-1f built; 1e (desktop layout) and 1f (Stuck panel, [0013](../docs/decisions/0013-stuck-options-on-the-mac-board.md)) are not published yet.

- Artifact slug: `7ba149b2-86c1-4fde-963f-c0010dec73bf`
- URL: https://claude.ai/artifact/GGT3fpAuVLnvwaywDkB2Qe (private to the owner; sign-in required)
- Live version after spike publish + declare: `1796947428-c799`

## Republish

1. `get_artifact` with the slug to read the current `version`.
2. `publish_files` with `slug`, `base_version` = that version, files `[{as: "index.html", path: "/Users/ashton/Claude/focus-buddy/board/index.html"}]`.
3. Capabilities stay declared across republishes. Changing them: `read_declaration`, then `declare_capabilities` (whole declaration, with the live `base_version`).
4. Commit the change here.

## Declared capabilities

- `mcp`: server `Linear`, tools `list_issues`, `save_issue`, `list_comments`, `save_comment`, `list_cycles`
- `desktop`: `{}`. Permissions are in the page's `claude-artifacts-manifest` tag: `overlay`, `shortcuts`, `menu-bar`, `notifications` (added in 1f for the break-over notification; asked on the first I need a break click)

No new capability is needed for 1f: the declaration stays as it is. Talk it through uses the Claude desktop deep link, not a capability: no artifact capability opens or starts a Claude chat. The `sample` capability could talk it through inside the board instead; that would need `sample: {}` declared, and is not used.
- `ui`: `{claims: "all"}`

Installing as a desktop app is done by the user from the Claude desktop app ("Install as app"). The page also shows an Install button when `install.state()` is `"available"`.

## What each control does (Linear writes)

All calls are on the `Linear` connector with `cache: false`. Reads: `list_issues`, `list_comments`, `list_cycles`.

| Control | Writes |
| --- | --- |
| Done tick | `save_issue {id, state: "Done"}` (on the checked-out task it checks in as Done) |
| I'm working on it | checks in any other checked-out task first; `save_issue {id, state: "In Progress"}`; `save_comment {issueId, body: "Checked out Dec 14 9:05 am"}` |
| Check in / Done | `save_issue {id, state: "Ready" or "Done"}`; `save_comment {id: commentId, body: "Checked out 9:05 - checked in 10:40 (95 min)"}` |
| Stuck? (Now card) | opens the Stuck panel in the card; the same three options sit in the side column (compact: the Stuck? toggle). No write, no website |
| I need a break | no Linear write. 15-minute timer (end time in local storage `breakEnd`), +5 min, Cancel; chime (Web Audio, context made on the click) and a desktop notification if `notifications` is granted |
| Talk it through | no Linear write. Link to `claude://claude.ai/new?q=<prompt>` (Claude desktop deep link, opens the Claude app) with the task title and id; also copies the prompt to the clipboard |
| Moved it forward | on the checked-out task: `save_issue {id, state: "Blocked"}`; `save_comment {id: commentId, body: "Checked out 9:05 am – checked in 10:40 am (95 min)"}`. On a selected row that isn't checked out: `save_issue {id, state: "Blocked"}` only. Keeps the Today label, so it moves to Follow-ups |
| Hide (follow-ups) | `save_issue {id, removeLabels: ["Today"]}` |
| Pull one more | shown when every main Today issue is Done: `save_issue {id, addLabels: ["Today"]}` on the first Ready issue in the current cycle (main project, no Today label). Exempt from the cap of 5 |
| Swap | picker of Ready cycle issues; checks the old one in if checked out; `save_issue {id: old, removeLabels: ["Today"], state: "Ready" if it was In Progress}`; `save_issue {id: new, addLabels: ["Today"]}` |
| Add (quick capture) | `save_issue {team: "ASH", title, assignee: "me", state: "Backlog"}` |
| Or do something lighter (break shelf) | lists Ready issues in non-main projects without Today; picking one is a check-out (no label change) |
| Float on top (installed app only) | window `frameless + alwaysOnTop`, global shortcut Alt+Shift+T show/hide, menu bar item "Today" |

## Layout ([0010](../docs/decisions/0010-artifact-is-the-mac-app.md))

- **Wide (window 760px or more):** slim sky band (title, date, "n of 5", `?`, Float/Install). Main column: the Now card, then Today rows (tick, title, id, project pill). Titles wrap in full everywhere, never cut off; a row's actions show on their own line under the title when it is selected (click) or focused. Side column (320px): Follow-ups, Quick capture, Stuck? (three options, then the break shelf), Diagnostics. A running break shows as a big countdown card above Now. Content up to 1100px, centred.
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
| b | I need a break (starts the timer) |
| t | Talk it through (checked-out task, else the selected row) |
| m | Moved it forward (checked-out task, else the selected row) |
| ? | Shortcut sheet |
| Esc | Close pickers and the sheet; leave the capture box |

Alt+Shift+T (global) shows or hides the app. Cmd+R reloads safely: everything comes back from Linear.

On load the checked-out task is found in Linear: an In Progress issue whose newest comment starts "Checked out" and has no "checked in". Comments it can't read are skipped. Nothing is kept in local storage except the Float on/off choice and a running break's end time.
