# Focus Buddy v2 — Today board plan

Dec 10, 2026 · @Ashton

## The shift: list first, timer second

Focus Buddy v2 opens to a **Today board**: the 3–5 things that matter today, always visible on your computer and phone. The timer is something you use when you need it, not something you have to start before you can see your tasks.

- **Today board.** Shows up to 5 tasks from SRI, Nimbus and Blue Gold, and you can always see it. You don't need a timer running to see them.
- **I'm working on it (check out).** Check out one task and the board focuses on it, and the issue moves to In Progress in Linear. You can only have one task checked out at a time.
- **Check in.** Check the task back in when you're done with it for the day. The board logs how long you had it out on the issue itself, so time adds up per task.
- **Stuck?** Starts the Focus Buddy mood timer for the task you have checked out, whether you start it from the board, your phone or the Kindle.
- **Quick capture.** One button and one text box. Whatever you type becomes a Linear Backlog issue and doesn't land on today's list. It's also a widget on your Pixel.
- **Break shelf.** Side-project tasks live in a separate "I need a break" area. You can pick one up to decompress without it crowding the board.
- **Done.** Tick it and the issue closes in Linear.

What doesn't change: Linear stays the one source of truth, you still plan at 8:30 pm, and the mood timers still work the way they do now.

## How it fits your flows

The board doesn't store any tasks of its own. It shows a filtered view of Linear, so there's no second list to keep in sync.

1. **Quarter (before Jan 1).** Choose your March priorities across SRI, Nimbus and Blue Gold, plus the 4th project once it's set. Make sure each one has issues in Linear.
2. **Week (Sunday 8:30 pm check-in).** Pick the week's one focus, then pull that week's issues into the current cycle.
3. **Night before (Mon–Thu 8:30 pm).** Claude suggests up to 5 tasks for tomorrow. You decide on each one, including anything left over from today, because nothing rolls over by itself. The ones you approve get the **Today** label.
4. **Sit down.** The board shows the Today list. Tap **I'm working on it** on one task. It's now checked out and In Progress.
5. **Stuck.** Tap **Stuck?** and the timer starts for the task you have checked out, wherever you start it.
6. **Stop for the day.** Check the task in. The board adds a comment to the issue, such as "Dec 14: 9:05–10:40, 95 min". The issue goes back to Ready, or to Done if you finished it.
7. **All 5 done.** A **Pull one more** button brings in one task at a time from the cycle.
8. **Anytime.** Use Quick capture for new thoughts, and the Break shelf when you need to decompress.

One label replaces the weekday "Do Date" labels you retired. The **Today** label means "on the board," and nothing else.

## What it looks like on computer and phone

The board is a Claude artifact that you install as a desktop app. The same page also opens on your phone.

| Where | What you see | How it works |
| --- | --- | --- |
| Computer | A floating window with the Today list, the checked-out task on top, the Quick capture box and the Break shelf. A hotkey shows or hides it. | You install the artifact from the Claude desktop app. It reads and writes Linear through your connector. |
| Pixel 10 Pro | A **Quick capture widget** on the home screen, and the Today list from a shortcut. | Widget: use Linear's own Android quick-create widget if it has one. If it doesn't, use a home-screen shortcut to a capture-only page. Board: the artifact link in the Claude app, with the pinned Linear Today view as backup. |
| Kindle | No change. It stays a timer starter only. | Starting a timer there uses the checked-out task instead of a random one. That's a small change in Focus Buddy's backend, and the Kindle screen stays the same. |

**Why a Claude app and not a new feature in the Vercel app:** the board uses your own Linear sign-in, so no API key lives in code or in Vercel. That's less to secure, and it leaves less to build.

## Build phases

Phase 0 takes no building, and on its own it gets you most of the value. Each later phase stands alone, so you can stop after any of them.

1. **Phase 0: Labels and views (this week, about 1 hr).** Choose your March priorities. **The Today label already exists in Linear. S**ave a Today view, then pin it on your Pixel and your computer. Use it for a week.
2. **Phase 1: Today board (before Dec 23).** The list, Done tick, I'm working on it with check-in and the time comment, Quick capture, the Break shelf, and the cap of 5 with Pull one more. Install it on your computer.
3. **Phase 2: Pixel capture widget (before Dec 23 if Linear's widget works, otherwise January).**
4. **Phase 3: Timers use the checked-out task (January).** Stuck? on the board, and timers started on the Kindle, both pick up the checked-out task. This change is in the Focus Buddy repo, so it goes through the coding track.
5. **Phase 4: 8:30 check-in sets the board.** It suggests tomorrow's list, applies the Today label once you OK it, and checks in anything you left checked out.
6. **Later (V2 list).** Energy analytics, and a time-per-task report built from the check-in comments.

Timing: your check-ins pause Dec 23–Jan 3 and the Skyline job starts Jan 1. Phases 0–1 fit before the break. Phases 2–3 come once your new weekday rhythm settles.

## Decisions and things to test

**Decided:**

- The board pulls from SRI, Nimbus and Blue Gold, plus a 4th main project once it's set. Everything else goes on the Break shelf.
- The cap is 5. Once all 5 are done, you pull in one more at a time.
- Nothing rolls over by itself. You decide each night.
- The Kindle stays a timer starter only.
- Quick capture creates a Linear Backlog issue.

**Also decided:**

- Ops Platform counts as main work and is tagged for both SRI and Nimbus. Focus Buddy, Personal and BOM go on the Break shelf.
- If a task is still checked out at 8:30 pm, the check-in asks what time you finished and logs that time on the issue.

**Test before you rely on it:**

- Whether the board can reach Linear on your Pixel through the Claude app. If it can't, the pinned Linear view covers the phone.
- Whether Linear's Android app has a quick-create home-screen widget.
- Whether the floating window stays out of the way on your screen setup.

**Security:** the board asks for only the Linear tools it needs: list issues, create or update an issue, and add a comment. It runs on your own sign-in, so no key is stored in it. Focus Buddy's Linear key stays server-side in Vercel's environment settings and never reaches the Kindle or a browser.

## Proposed Linear tasks and next step

These are proposed for the Focus Buddy project, assigned to you, with no due date or priority. Nothing has been created yet.

| Task | Estimate |
| --- | --- |
| Pick March priorities across SRI, Nimbus and Blue Gold, and make sure each has issues in Linear | 2 |
| Mark each remaining project as main or break (including Ops Platform) | 1 |
| Add the Today label and a saved Today view, then pin it on the Pixel and desktop | 1 |
| Run Phase 0 for one week and note what's missing | 1 |
| Check whether Linear's Android app has a quick-create widget | 1 |
| Board: Today list, Done tick, cap of 5 with Pull one more | 3 |
| Board: I'm working on it, check-in and the time comment | 2 |
| Board: Quick capture box and Break shelf; install on desktop | 2 |
| Focus Buddy and Kindle: timers start on the checked-out task | 2 |
| 8:30 check-in: suggest the Today list and check in open tasks | 2 |

**Next step: the coding track.** The board and the Focus Buddy changes go through your usual flow: update docs/INTENT.md, add the phases to docs/DEV-PLAN.md, and let the Focus Buddy PM chat turn them into issues. If the PM chat takes over the build tasks, you'd create only the first five rows by hand.

Build spec for Claude Code: Claude Code handoff


---

# Claude Code handoff: Focus Buddy v2 Today board

This is the build spec for Phases 1–4 in the Plan tab. It goes through the coding track: intent interview, then docs/INTENT.md, then docs/DEV-PLAN.md, then the Focus Buddy PM chat.

## Kickoff prompt

Paste this into a new Claude Code session on the Focus Buddy repo:

```
Start the coding track for Focus Buddy v2 (the Today board).
The spec is the "Claude Code handoff" tab of this Claude Doc. Read it with the Claude Docs tools:
https://claude.ai/artifact/Nf9q62s5fnGovkZust6s29
Run my intent interview, then update docs/INTENT.md and docs/DEV-PLAN.md from the spec, and hand off to the Focus Buddy PM chat.
Build the Today board as a Claude artifact that installs as a desktop app. Focus Buddy changes go in this repo.
Run the launch security review before anything goes live.
```

## What to build

| Part | What it does | Where it lives |
| --- | --- | --- |
| Today board | Shows the Today list, with check out, check in, Done, Pull one more, Quick capture and the Break shelf | A Claude artifact using the desktop capability (floating window, menu bar or tray icon, hotkey) and the mcp capability to reach Linear |
| Pixel capture | Creates a Backlog issue in 3 taps or fewer | Linear's Android quick-create widget if it has one. Otherwise a capture-only page saved to the home screen |
| Focus Buddy timers | Stuck? opens Focus Buddy with the issue already chosen (?task=ASH-123). A timer started on the Kindle uses the checked-out issue | Focus Buddy repo on Vercel. The Kindle screen doesn't change |
| 8:30 check-in | Suggests tomorrow's list, applies the Today label once Ashton OKs it, and asks the finish time for anything still checked out | The existing nightly check-in |

## Linear rules

- **Workspace:** team Ashton (ASH). Every issue is assigned to Ashton. Statuses in use: Backlog, Ready, In Progress, Done.
- **Today:** use the existing **Today** label. The board shows open issues with that label that are assigned to Ashton.
- **Main projects:** SRI, Nimbus, Blue Gold and Ops Platform. Ops Platform issues show an "SRI + Nimbus" tag. Keep the list in one config spot so a 4th project can be added.
- **Break shelf:** Ready issues in any other project (for example Focus Buddy, Personal, BOM) that don't have the Today label.
- **Cap:** at most 5 Today issues, and the board refuses a 6th. When all of them are Done, **Pull one more** adds one Ready issue from the current cycle, from a main project, and gives it the Today label.
- **Check out:** sets the status to In Progress. Only one issue can be checked out at a time, so checking out another one checks in the first.
- **Check in:** adds a comment like "Checked out 9:05 – checked in 10:40 (95 min)" and sets the status to Ready, or to Done if finished.
- **Forgotten check-in:** the 8:30 check-in asks what time Ashton finished and writes the comment using that time.
- **No rollover:** the Today label stays on unfinished issues until the 8:30 check-in, where Ashton decides on each one. Friday's check-in clears the label.
- **Quick capture:** creates an issue in team Ashton, assigned to Ashton, with status Backlog and no project, label or estimate. These get sorted at the 8:30 check-in.

## Done when

- [ ] Opening the board shows the Today list within 2 seconds, without starting a timer
- [ ] A 6th Today issue is refused
- [ ] Only one issue can be checked out at a time
- [ ] Check-in writes the time comment, and a forgotten check-in uses the finish time Ashton gives
- [ ] Quick capture creates a Backlog issue from the board and from the Pixel
- [ ] A timer started on the Kindle or from Stuck? attaches to the checked-out issue
- [ ] The launch security review passes

## Security

- The board declares only the Linear tools it uses: list issues, get an issue, save an issue, save a comment. It runs on Ashton's own connector sign-in, so it holds no key.
- Text from Linear is shown as plain text and never inserted as HTML.
- Focus Buddy's Linear key stays server-side in Vercel's environment settings. It's never committed and never sent to the Kindle or a browser. The Kindle's PIN login stays as it is.

## Out of scope

Changes to the Kindle screen, energy analytics, and time-per-task reports. Those stay on the V2 list.
