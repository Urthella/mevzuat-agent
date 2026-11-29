import assert from "node:assert/strict";
import { test } from "node:test";
import { golden } from "../src/golden.ts";
import { reportPage } from "../web/report.ts";

test("the evaluation page says what the questions were used for, and shows no held-out question", () => {
  const page = reportPage();
  assert.ok(page.includes("10/12") && page.includes("24") && page.includes("ayar"));
  assert.doesNotMatch(page, /\{\{/);
  for (const q of golden) assert.equal(page.includes(q.soru.replaceAll('"', "&quot;")), q.split === "tune" && !!q.madde);
});
