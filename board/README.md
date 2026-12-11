# Today board (Phase 1a spike)

Source for the Today board, a Claude artifact installed as a Mac app ([decision 0002](../docs/decisions/0002-board-source-in-repo.md)).
`index.html` is one self-contained file, no build step. Currently a spike: lists open ASH issues with the Today label assigned to me.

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
