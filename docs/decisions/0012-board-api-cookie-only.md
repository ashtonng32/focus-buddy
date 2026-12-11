# 0012: /api/board takes the signed-in cookie only

Date: 2026-12-10. Status: Provisional (agent). Decided by: agent (security review). Supersedes the auth line of [0011](0011-board-api-choices.md).

## Context
`/api/board` used `authedDb()`, which also accepts the Kindle bearer token. The Kindle never calls this route, and the token lives on a shared device. Through it the token could create Linear issues and change labels and states.

## Decision
`/api/board` uses `authedSession()`: the allowed Supabase user's cookie only. Any `Authorization` header is refused.

## Why
Least privilege at no cost: the phone page already sends the cookie.

## Alternatives rejected
- Keep `authedDb()`: the Kindle token already marks Done through `/api/checkin`, but it has no need to capture, swap or relabel.
