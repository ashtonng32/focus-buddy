# 0004: Timers find the checked-out issue through Linear

Date: 2026-12-10. Status: Provisional (agent). Decided by: agent.

## Context
Stuck? and Kindle timers must use the checked-out task. The Kindle screen must not change.

## Decision
Focus Buddy's Linear provider looks up the In Progress Today issue and `/api/today` puts it first. The board's Stuck? also passes `?task=ASH-123`.

## Why
The Kindle already starts on the first task from `/api/today`, so it needs no change. No new link between the board and Focus Buddy.

## Alternatives rejected
- The board calling a Focus Buddy API: would need a token in the artifact.

## Consequences
The 60-second Today cache must not hide a fresh check-out.
