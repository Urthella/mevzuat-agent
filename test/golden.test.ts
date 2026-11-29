import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Article } from "../src/parse.ts";

interface Question { id: string; split: "tune" | "test"; soru: string; madde?: string; alinti?: string; tuzak?: string }
const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const golden: Question[] = read("../golden/golden.json");
const articles = new Map((read("../data/corpus.json").articles as Article[]).map((a) => [a.id, a]));

test("40 answerable and 10 trap questions, 15 of them held out, none twice", () => {
  const count = (pick: (q: Question) => unknown) => golden.filter(pick).length;
  assert.deepEqual([count((q) => q.madde), count((q) => q.tuzak), count((q) => q.split === "test"), count((q) => q.split === "test" && q.tuzak)], [40, 10, 15, 3]);
  assert.equal(new Set(golden.map((q) => q.soru)).size, 50);
  assert.equal(new Set(golden.map((q) => q.id)).size, 50);
  for (const q of golden) assert.notEqual(!!(q.madde && q.alinti), !!q.tuzak, q.id);
});

test("every quote is in its article, word for word, and in no other", () => {
  for (const q of golden.filter((q) => q.madde)) {
    const article = articles.get(q.madde!);
    assert.ok(article && !article.repealed, `${q.id}: ${q.madde}`);
    assert.ok(article.text.includes(q.alinti!), `${q.id}: not in ${q.madde}: ${q.alinti}`);
    assert.deepEqual([...articles.values()].filter((a) => a.text.includes(q.alinti!)).map((a) => a.id), [q.madde], q.id);
  }
});
