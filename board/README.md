# Today board (Phase 1)

Source for the Today board, a Claude artifact installed as a Mac app ([decision 0002](../docs/decisions/0002-board-source-in-repo.md)).
`index.html` is one self-contained file, no build step. Phase 1b-1d built, not yet published (the live artifact is still the spike).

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
| I'm working on it | checks in any other checked-out task first; `save_issue {id, state: "In Progress"}`; `save_comment {issueId, body: "Checked out Dec 14 9:05 am"}` |
| Check in / Done | `save_issue {id, state: "Ready" or "Done"}`; `save_comment {id: commentId, body: "Checked out 9:05 - checked in 10:40 (95 min)"}` |
| Stuck? | plain link to Focus Buddy `/?task=ASH-123`, no write |
| Hide (follow-ups) | `save_issue {id, removeLabels: ["Today"]}` |
| Pull one more | shown when every main Today issue is Done: `save_issue {id, addLabels: ["Today"]}` on the first Ready issue in the current cycle (main project, no Today label). Exempt from the cap of 5 |
| Swap | picker of Ready cycle issues; checks the old one in if checked out; `save_issue {id: old, removeLabels: ["Today"], state: "Ready" if it was In Progress}`; `save_issue {id: new, addLabels: ["Today"]}` |
| Add (quick capture) | `save_issue {team: "ASH", title, assignee: "me", state: "Backlog"}` |
| I need a break shelf | lists Ready issues in non-main projects without Today; picking one is a check-out (no label change) |
| Float on top (installed app only) | window `frameless + alwaysOnTop`, global shortcut Alt+Shift+T show/hide, menu bar item "Today" |

On load the checked-out task is found in Linear: an In Progress issue whose newest comment starts "Checked out" and has no "checked in". Comments it can't read are skipped. Nothing is kept in local storage except the Float on/off choice.
