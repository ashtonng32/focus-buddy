# 0002: Board source lives in the repo

Date: 2026-12-10. Status: Accepted. Decided by: Ashton.

## Context
The board is a Claude artifact installed as a desktop app. Its HTML has to live somewhere.

## Decision
Source in `board/` in this repo. Publish to the artifact from there with `publish_files`.

## Why
Git history, normal review, and the security review can read it.

## Alternatives rejected
- Artifact only: no git history and outside the coding track.

## Consequences
Every board change is a commit, then a publish. The artifact's slug goes in `board/README.md` once it exists.
