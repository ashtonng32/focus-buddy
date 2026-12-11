# 0009: The phone gets a Today page inside Focus Buddy

Date: 2026-12-10. Status: Accepted (Ashton: build it in Focus Buddy). Details marked agent are provisional.

## Context
The Today board is a Claude artifact. On the Pixel it only opens inside the Claude app, so it isn't one tap away like Focus Buddy is.

## Decision
- Build a `/today` page in Focus Buddy for the phone (Ashton).
- The app opens on Today; the mood picker is one tap away (Ashton, 2026-12-10). The manifest `start_url` becomes `/today`.
- It talks to Linear through Focus Buddy's server, with the key already in Vercel. No key on the phone (agent).
- The board rules live once on the server in `lib/server/board/rules.ts` with tests, and the page follows the same decisions as the Mac board: 0003, 0006, 0008 (agent).
- The Mac keeps the artifact board ([0010](0010-artifact-is-the-mac-app.md), Ashton).

## Why
Focus Buddy is already on the home screen and signed in, and its server already reads and writes Linear.

## Alternatives rejected
- The artifact link in the Claude Android app: an extra app and extra taps, and untested with the Linear connector.
- Linear's own app with a saved view: no check out or check in, cap, or Swap.

## Consequences
Two boards follow the same rules in two places: the artifact (Mac) and `/today` (phone). A rule change has to land in both until one replaces the other (IMPROVEMENTS I5).
