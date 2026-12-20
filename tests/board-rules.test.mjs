// Run with `npm test` (node --test; no dependencies). Node strips the TypeScript types on import.
import test from "node:test";
import assert from "node:assert/strict";
import {
  CAP, allDone, canAdd, canPull, checkinComment, checkoutComment, classify, countText, formatClock, formatStamp,
  isFollowUp, isMain, lastDayEnd, openCheckoutComment, parseCheckoutComment, pickCheckedOut, projectTag, splitToday,
  staleDone, zonedToUtc, parseTimer, timerEnds, timerFromNow,
} from "../lib/server/board/rules.ts";

const issue = (extra = {}) => ({ status: "Ready", statusType: "unstarted", completedAt: null, project: "SRI", ...extra });
const CUT = new Date("2026-12-10T03:30:00Z"); // 8:30 pm Dec 9 in Denver (MST, UTC-7)

test("classification: open issues count, Blocked and In Review are follow-ups", () => {
  assert.equal(classify(issue(), CUT), "counted");
  assert.equal(classify(issue({ status: "In Progress", statusType: "started" }), CUT), "counted");
  assert.equal(classify(issue({ status: "Backlog", statusType: "backlog" }), CUT), "counted");
  assert.equal(classify(issue({ status: "Blocked", statusType: "started" }), CUT), "followUp");
  assert.equal(classify(issue({ status: "In Review", statusType: "started" }), CUT), "followUp");
  assert.ok(isFollowUp({ status: "Blocked" }));
  assert.ok(!isFollowUp({ status: "Ready" }));
});

test("classification: Done counts only when finished since the cut-off", () => {
  const done = (completedAt) => issue({ status: "Done", statusType: "completed", completedAt });
  assert.equal(classify(done("2026-12-10T03:30:00Z"), CUT), "counted"); // exactly at the cut-off
  assert.equal(classify(done("2026-12-10T15:00:00Z"), CUT), "counted");
  assert.equal(classify(done("2026-12-10T03:29:59Z"), CUT), "ignore");
  assert.equal(classify(done(null), CUT), "ignore");
  assert.equal(classify(issue({ status: "Canceled", statusType: "canceled" }), CUT), "ignore");
});

test("splitToday separates counted from follow-ups", () => {
  const list = [issue({ id: 1 }), issue({ id: 2, status: "Blocked" }), issue({ id: 3, status: "Done", statusType: "completed", completedAt: "2026-12-09T10:00:00Z" })];
  const { counted, followUps } = splitToday(list, CUT);
  assert.deepEqual(counted.map((i) => i.id), [1]);
  assert.deepEqual(followUps.map((i) => i.id), [2]);
});

test("counts, canPull, canAdd, n of 5", () => {
  const done = issue({ status: "Done", statusType: "completed" });
  assert.equal(CAP, 5);
  assert.equal(allDone([]), false); // at least one
  assert.equal(canPull([done, done]), true);
  assert.equal(canPull([done, issue()]), false);
  assert.equal(canAdd(4), true);
  assert.equal(canAdd(5), false); // a 6th is refused
  assert.equal(countText(3), "3 of 5");
  assert.equal(countText(7), "7 of 5 · 2 over");
});

test("follow-ups do not stop Pull one more", () => {
  const done = issue({ status: "Done", statusType: "completed", completedAt: "2026-12-10T15:00:00Z" });
  const { counted } = splitToday([done, issue({ status: "Blocked" })], CUT);
  assert.equal(canPull(counted), true);
});

test("project tag and main projects", () => {
  assert.equal(projectTag("Ops Platform"), "SRI + Nimbus");
  assert.equal(projectTag("SRI"), "SRI");
  assert.equal(projectTag(null), "No project");
  const main = ["sri", "nimbus", "blue gold", "ops platform", "predictit"];
  assert.ok(isMain("Blue Gold", main));
  assert.ok(isMain(" Predictit ", main));
  assert.ok(!isMain("Focus Buddy", main));
  assert.ok(!isMain(null, main));
});

test("lastDayEnd: before and after 8:30 pm Denver, in winter (MST)", () => {
  // 7 pm Dec 10 Denver = 02:00Z Dec 11 -> last cut-off is 8:30 pm Dec 9 = 03:30Z Dec 10
  assert.equal(lastDayEnd(new Date("2026-12-11T02:00:00Z")).toISOString(), "2026-12-10T03:30:00.000Z");
  // 9 pm Dec 10 Denver = 04:00Z Dec 11 -> today's 8:30 pm = 03:30Z Dec 11
  assert.equal(lastDayEnd(new Date("2026-12-11T04:00:00Z")).toISOString(), "2026-12-11T03:30:00.000Z");
  // exactly 8:30 pm counts as past
  assert.equal(lastDayEnd(new Date("2026-12-11T03:30:00Z")).toISOString(), "2026-12-11T03:30:00.000Z");
  // the server's UTC date differs from Denver's: 10 am Denver on Dec 10 is still Dec 10 in UTC
  assert.equal(lastDayEnd(new Date("2026-12-10T17:00:00Z")).toISOString(), "2026-12-10T03:30:00.000Z");
});

test("lastDayEnd: in summer (MDT, UTC-6)", () => {
  assert.equal(lastDayEnd(new Date("2026-07-15T20:00:00Z")).toISOString(), "2026-07-15T02:30:00.000Z"); // 2 pm
  assert.equal(lastDayEnd(new Date("2026-07-16T03:00:00Z")).toISOString(), "2026-07-16T02:30:00.000Z"); // 9 pm
});

test("lastDayEnd: DST changes (2026: spring forward Mar 8, fall back Nov 1)", () => {
  // Spring forward: Mar 8 2:00 am MST -> 3:00 am MDT. Noon Mar 8 Denver = 18:00Z; previous cut-off Mar 7 8:30 pm MST = 03:30Z Mar 8.
  assert.equal(lastDayEnd(new Date("2026-03-08T18:00:00Z")).toISOString(), "2026-03-08T03:30:00.000Z");
  // 9 am Mar 9 Denver (MDT) = 15:00Z; previous cut-off Mar 8 8:30 pm MDT = 02:30Z Mar 9.
  assert.equal(lastDayEnd(new Date("2026-03-09T15:00:00Z")).toISOString(), "2026-03-09T02:30:00.000Z");
  // Fall back: Nov 1 2:00 am MDT -> 1:00 am MST. 9 am Nov 1 Denver (MST) = 16:00Z; previous cut-off Oct 31 8:30 pm MDT = 02:30Z Nov 1.
  assert.equal(lastDayEnd(new Date("2026-11-01T16:00:00Z")).toISOString(), "2026-11-01T02:30:00.000Z");
  // 9 pm Nov 1 Denver (MST) = 04:00Z Nov 2; cut-off Nov 1 8:30 pm MST = 03:30Z Nov 2.
  assert.equal(lastDayEnd(new Date("2026-11-02T04:00:00Z")).toISOString(), "2026-11-02T03:30:00.000Z");
  // Month and year edges: 10 am Jan 1 Denver -> Dec 31 8:30 pm = 03:30Z Jan 1.
  assert.equal(lastDayEnd(new Date("2027-01-01T17:00:00Z")).toISOString(), "2027-01-01T03:30:00.000Z");
});

test("zonedToUtc", () => {
  assert.equal(zonedToUtc(2026, 12, 10, 9, 5).toISOString(), "2026-12-10T16:05:00.000Z");
  assert.equal(zonedToUtc(2026, 7, 10, 9, 5).toISOString(), "2026-07-10T15:05:00.000Z");
});

test("time text is Denver time even though the server runs in UTC", () => {
  assert.equal(formatClock(new Date("2026-12-14T16:05:00Z")), "9:05 am");
  assert.equal(formatClock(new Date("2026-12-14T17:40:00Z")), "10:40 am");
  assert.equal(formatClock(new Date("2026-12-14T19:00:00Z")), "12:00 pm");
  assert.equal(formatClock(new Date("2026-12-14T07:00:00Z")), "12:00 am");
  assert.equal(formatClock(new Date("2026-12-15T03:05:00Z")), "8:05 pm");
  assert.equal(formatStamp(new Date("2026-12-14T16:05:00Z")), "Dec 14 9:05 am");
  assert.equal(formatStamp(new Date("2026-12-15T03:05:00Z")), "Dec 14 8:05 pm"); // still the 14th in Denver
});

test("check-out and check-in comment text", () => {
  assert.equal(checkoutComment(new Date("2026-12-14T16:05:00Z")), "Checked out Dec 14 9:05 am");
  const start = new Date("2026-12-14T16:05:00Z");
  const end = new Date("2026-12-14T17:40:00Z");
  assert.equal(checkinComment(start, end), "Checked out 9:05 am – checked in 10:40 am (95 min)");
  assert.equal(checkinComment(end, start), "Checked out 10:40 am – checked in 9:05 am (0 min)"); // never negative
});

test("parse: open, closed, and old 24-hour comments", () => {
  assert.deepEqual(parseCheckoutComment("Checked out Dec 14 9:05 am"), {
    open: true, startMinutes: 545, endMinutes: null, mins: null, date: { month: 12, day: 14 },
  });
  const closed = parseCheckoutComment("Checked out 9:05 am – checked in 10:40 am (95 min)");
  assert.equal(closed.open, false);
  assert.equal(closed.startMinutes, 545);
  assert.equal(closed.endMinutes, 640);
  assert.equal(closed.mins, 95);
  // old 24-hour forms
  const old = parseCheckoutComment("Checked out Dec 14 13:05");
  assert.equal(old.open, true);
  assert.equal(old.startMinutes, 13 * 60 + 5);
  const oldClosed = parseCheckoutComment("Checked out 13:05 – checked in 14:40 (95 min)");
  assert.equal(oldClosed.open, false);
  assert.equal(oldClosed.startMinutes, 785);
  assert.equal(oldClosed.endMinutes, 880);
  // pm and 12 am/pm
  assert.equal(parseCheckoutComment("Checked out Dec 14 12:30 pm").startMinutes, 750);
  assert.equal(parseCheckoutComment("Checked out Dec 14 12:30 am").startMinutes, 30);
  assert.equal(parseCheckoutComment("Checked out 8:05 pm – checked in 8:50 pm (45 min)").startMinutes, 20 * 60 + 5);
  // not ours, or unreadable but still ours
  assert.equal(parseCheckoutComment("Waiting (Dec 14): blocked"), null);
  assert.equal(parseCheckoutComment(""), null);
  assert.equal(parseCheckoutComment(null), null);
  const odd = parseCheckoutComment("Checked out sometime");
  assert.equal(odd.open, true);
  assert.equal(odd.startMinutes, null);
  assert.equal(parseCheckoutComment("  checked out Dec 3 9:00 am  ").open, true);
});

test("openCheckoutComment: the newest check-out comment decides, as the Mac board", () => {
  const c = (id, body, createdAt) => ({ id, body, createdAt });
  const got = openCheckoutComment([
    c("a", "Checked out Dec 13 9:05 am", "2026-12-13T16:05:00Z"),
    c("b", "Checked out 9:05 am – checked in 10:40 am (95 min)", "2026-12-14T16:05:00Z"),
    c("c", "Checked out Dec 14 11:00 am", "2026-12-14T18:00:00Z"),
    c("d", "Just a note", "2026-12-14T19:00:00Z"),
    c("e", "Checked out Dec 14 noon", "not a date"),
  ]);
  assert.equal(got.id, "c");
  assert.equal(openCheckoutComment([c("b", "Checked out 9:05 am – checked in 10:40 am (95 min)", "2026-12-14T16:05:00Z")]), null);
  assert.equal(openCheckoutComment([]), null);
  // An older open comment under a newer checked-in one is not a check-out.
  assert.equal(
    openCheckoutComment([
      c("a", "Checked out Dec 14 9:00 am", "2026-12-14T16:00:00Z"),
      c("b", "Checked out 9:05 am – checked in 10:40 am (95 min)", "2026-12-14T16:05:00Z"),
    ]),
    null,
  );
});

test("pickCheckedOut: newest start wins, bad dates are skipped", () => {
  assert.equal(pickCheckedOut([]), null);
  const got = pickCheckedOut([
    { n: 1, startedAt: "2026-12-14T16:00:00Z" },
    { n: 2, startedAt: new Date("2026-12-14T18:00:00Z") },
    { n: 3, startedAt: "garbage" },
  ]);
  assert.equal(got.n, 2);
});

test("stale-Done sweep picks only issues finished before the cut-off", () => {
  const got = staleDone(
    [
      { id: 1, completedAt: "2026-12-05T10:00:00Z" },
      { id: 2, completedAt: "2026-12-10T15:00:00Z" },
      { id: 3, completedAt: null },
      { id: 4, completedAt: "2026-12-10T03:30:00Z" },
    ],
    CUT,
  );
  assert.deepEqual(got.map((i) => i.id), [1]);
});

test("timers ride on the check-out comment", () => {
  const at = new Date("2026-12-14T16:05:00Z"); // 9:05 am Denver
  assert.equal(checkoutComment(at, { mode: "steady", minutes: 50 }), "Checked out Dec 14 9:05 am · Steady timer, 50 min");
  assert.equal(checkoutComment(at, { mode: null, minutes: 20 }), "Checked out Dec 14 9:05 am · Timer, 20 min");
  assert.equal(checkoutComment(at, null), "Checked out Dec 14 9:05 am");
  assert.deepEqual(parseTimer("Checked out Dec 14 9:05 am · Flow timer, 90 min"), { mode: "flow", minutes: 90 });
  assert.deepEqual(parseTimer("Checked out Dec 14 9:05 am · Timer, 20 min"), { mode: null, minutes: 20 });
  assert.equal(parseTimer("Checked out Dec 14 9:05 am"), null);
  assert.equal(parseTimer("Checked out 9:05 am – checked in 10:40 am (95 min)"), null);
  assert.equal(parseTimer("Checked out Dec 14 9:05 am · Steady timer, 0 min"), null);
  assert.equal(parseTimer("Waiting · Steady timer, 50 min"), null);
  // A timer comment still reads as an open check-out with the right start.
  const p = parseCheckoutComment("Checked out Dec 14 9:05 am · Steady timer, 50 min");
  assert.equal(p.open, true);
  assert.equal(p.startMinutes, 9 * 60 + 5);
  assert.equal(p.mins, null);
  assert.equal(timerEnds(at, { mode: "steady", minutes: 50 }).toISOString(), "2026-12-14T16:55:00.000Z");
  // Keep going 40 min after check-out with 30 more: 70 min from check-out.
  assert.deepEqual(timerFromNow(at, new Date("2026-12-14T16:45:00Z"), 30, "steady"), { mode: "steady", minutes: 70 });
  assert.equal(timerFromNow(at, at, 0, null).minutes, 1);
});
