// Run with `npm test`.
import test from "node:test";
import assert from "node:assert/strict";
import { BREAK_MS, breakState, countdownText } from "../lib/break-timer.ts";

const NOW = 1_800_000_000_000;

test("no stored value or garbage is no break", () => {
  assert.equal(breakState(null, NOW).kind, "none");
  assert.equal(breakState("abc", NOW).kind, "none");
  assert.equal(breakState("-5", NOW).kind, "none");
});

test("a future end time is running", () => {
  const s = breakState(String(NOW + BREAK_MS), NOW);
  assert.equal(s.kind, "running");
  assert.equal(s.remainingMs, BREAK_MS);
});

test("an end time just passed is over (closed and reopened)", () => {
  assert.equal(breakState(String(NOW - 60_000), NOW).kind, "over");
});

test("a break that ended long ago is forgotten", () => {
  assert.equal(breakState(String(NOW - 7 * 3600_000), NOW).kind, "none");
});

test("countdown text rounds up and pads seconds", () => {
  assert.equal(countdownText(BREAK_MS), "15:00");
  assert.equal(countdownText(61_000), "1:01");
  assert.equal(countdownText(100), "0:01");
  assert.equal(countdownText(0), "0:00");
  assert.equal(countdownText(-5), "0:00");
});
