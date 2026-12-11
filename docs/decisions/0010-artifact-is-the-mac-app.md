# 0010: The artifact is the Mac app; the website is the phone

Date: 2026-12-10. Status: Accepted. Decided by: Ashton.

## Context
The board artifact was built as a narrow column that also had to work on a phone. The phone now gets its own Today page on the Focus Buddy website ([0009](0009-phone-today-page-in-focus-buddy.md)).

## Decision
- The Claude artifact is the Mac app only. It is laid out for a desktop window, not a phone.
- The Today page on the Focus Buddy website is what Ashton uses on the Pixel.
- Both stay. They follow the same rules (0003, 0006, 0008).

## Why
Each device gets the version that fits it: an installed Mac app with a hotkey and menu bar, and a home-screen app on the phone.

## Alternatives rejected
- One board for both: the artifact only opens inside the Claude app on the phone; the website has no hotkey, menu bar or floating window on the Mac.

## Consequences
The artifact can drop phone layout work and use desktop patterns: a wide window with columns, keyboard shortcuts, hover. It keeps a compact mode for Float on top. IMPROVEMENTS I5 (rules in two places) is accepted on purpose.
