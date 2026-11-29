import assert from "node:assert/strict";
import { test } from "node:test";
import { measure, rrf } from "../src/metrics.ts";

test("recall counts the right article within k, MRR its place", () => {
  const m = measure([{ want: "a", got: ["a", "b"] }, { want: "b", got: ["x", "y", "b"] }, { want: "c", got: ["x"] }]);
  assert.deepEqual([m.r1, m.r5], [1 / 3, 2 / 3]);
  assert.ok(Math.abs(m.mrr - (1 + 1 / 3) / 3) < 1e-9);
});
test("rrf favours what both lists rank well", () => {
  assert.equal(rrf([["a", "b", "c"], ["c", "b", "a", "d"], ["b", "d"]])[0], "b");
});
