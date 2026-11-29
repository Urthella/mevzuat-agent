import assert from "node:assert/strict";
import { test } from "node:test";
import { Bm25, stem5, tokenize } from "../src/bm25.ts";

test("Turkish case: İ and I lower to i and ı, so both spellings meet", () => {
  assert.deepEqual(tokenize("İŞÇİ’nin ISRARI, 14 gün"), ["işçi", "nin", "ısrarı", "14", "gün"]);
});
test("stem5 keeps a word's first five letters, where Turkish roots are", () => {
  assert.deepEqual(stem5("izinlerimizden izinli gün"), ["izinl", "izinl", "gün"]);
});
test("rarer words weigh more, repeats count less each time, long texts don't win by length", () => {
  const b = new Bm25(["kira kira kira", "kira depozito", "kira ev ev ev ev ev ev", "bahçe"], tokenize);
  const s = b.scores("depozito kira");
  assert.ok(s[1] > s[0] && s[0] > s[2] && s[3] === 0);
  assert.ok(s[0] < 3 * new Bm25(["kira", "kira depozito", "kira ev", "bahçe"], tokenize).scores("kira")[0]);
});
