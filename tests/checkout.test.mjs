// Run with `npm test` (node --test; no dependencies). Node strips the TypeScript types on import.
import test from "node:test";
import assert from "node:assert/strict";
import { buildTodayList, isClosedStatus, parseIdentifier, pickNewest } from "../lib/server/tasks/checkout.ts";
import { findCheckedOut } from "../lib/server/tasks/linear.ts";

process.env.LINEAR_TEAM_ID = "team-1";
process.env.LINEAR_TODAY_LABEL_ID = "today";

const task = (id, extra = {}) => ({
  id,
  title: id,
  status: "Ready",
  effort: null,
  due: null,
  firstStep: "x",
  parentId: null,
  subtaskIds: [],
  ...extra,
});

const node = (id, updatedAt, project = null) => ({
  id,
  title: `Issue ${id}`,
  description: null,
  estimate: null,
  dueDate: null,
  updatedAt,
  state: { name: "In Progress" },
  parent: null,
  project: project ? { name: project } : null,
  children: { nodes: [] },
});

const fakeLinear = (nodes) => {
  const calls = [];
  const request = async (query, variables) => {
    calls.push({ query, variables });
    return { issues: { nodes } };
  };
  return { request, calls };
};

test("getCheckedOut: newest update wins", async () => {
  const { request } = fakeLinear([node("a", "2026-12-10T09:00:00Z"), node("b", "2026-12-10T11:00:00Z"), node("c", "2026-12-10T10:00:00Z")]);
  assert.equal((await findCheckedOut(request)).id, "b");
});

test("getCheckedOut: a break issue without the Today label is included", async () => {
  const { request, calls } = fakeLinear([node("break", "2026-12-10T12:00:00Z", "Personal")]);
  assert.equal((await findCheckedOut(request)).id, "break");
  const f = calls[0].variables.filter;
  assert.equal(f.labels, undefined); // no label filter
  assert.deepEqual(f.assignee, { isMe: { eq: true } });
  assert.equal(f.state.id.eq, "aaa03b78-40c9-468e-a50f-bd0de00be880");
});

test("getCheckedOut: hidden projects are skipped; none gives null", async () => {
  const { request } = fakeLinear([node("ai", "2026-12-10T12:00:00Z", "AI Agents")]);
  assert.equal(await findCheckedOut(request), null);
  assert.equal(await findCheckedOut(fakeLinear([]).request), null);
});

test("getCheckedOut: a main-project issue counts only with the Today label", async () => {
  const off = { ...node("main-off", "2026-12-10T12:00:00Z", "SRI"), labels: { nodes: [] } };
  const on = { ...node("main-on", "2026-12-10T09:00:00Z", "Nimbus"), labels: { nodes: [{ id: "today" }] } };
  assert.equal((await findCheckedOut(fakeLinear([off, on]).request)).id, "main-on");
  assert.equal(await findCheckedOut(fakeLinear([off]).request), null);
});

test("pickNewest ignores unreadable dates", () => {
  assert.equal(pickNewest([{ updatedAt: "", issue: "bad" }, { updatedAt: "2026-01-01T00:00:00Z", issue: "ok" }]), "ok");
  assert.equal(pickNewest([]), null);
});

test("/api/today list: checked-out first, deduped, even without the Today label", () => {
  const ordered = [task("1"), task("2"), task("3")];
  assert.deepEqual(buildTodayList({ ordered, checkedOut: task("3"), requested: null }).map((t) => t.id), ["3", "1", "2"]);
  assert.deepEqual(buildTodayList({ ordered, checkedOut: task("break"), requested: null }).map((t) => t.id), ["break", "1", "2", "3"]);
  assert.deepEqual(buildTodayList({ ordered, checkedOut: null, requested: null }).map((t) => t.id), ["1", "2", "3"]);
});

test("/api/today list: requested task goes first, then checked-out", () => {
  const ordered = [task("1"), task("2")];
  const ids = buildTodayList({ ordered, checkedOut: task("2"), requested: task("9") }).map((t) => t.id);
  assert.deepEqual(ids, ["9", "2", "1"]);
});

test("/api/today list: the client's own skip drops the checked-out task, not the requested one", () => {
  const ordered = [task("1")];
  assert.deepEqual(buildTodayList({ ordered, checkedOut: task("2"), requested: null, exclude: ["2"] }).map((t) => t.id), ["1"]);
  assert.deepEqual(buildTodayList({ ordered, checkedOut: null, requested: task("2"), exclude: ["2"] }).map((t) => t.id), ["2", "1"]);
});

test("?task= parsing", () => {
  assert.equal(parseIdentifier("ash-123"), "ASH-123");
  assert.equal(parseIdentifier(" ASH-7 "), "ASH-7");
  for (const bad of ["", null, "123", "ASH-", "ASH-1; drop", "a b-1", "ENG-12"]) assert.equal(parseIdentifier(bad), null);
  assert.equal(isClosedStatus("Done"), true);
  assert.equal(isClosedStatus("In Progress"), false);
});
