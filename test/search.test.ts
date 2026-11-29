import assert from "node:assert/strict";
import { test } from "node:test";
import { byBest } from "../src/corpus.ts";
import { passages } from "../src/corpus.ts";
import { gate } from "../src/gate.ts";
import { SCOPE, describe, search } from "../src/search.ts";
import { pack, unpack, vectors } from "../src/vectors.ts";

// Stand-ins for the models: one axis per passage, and a reranker that likes one phrase.
const own = passages.map((_, i) => Float32Array.from({ length: passages.length }, (_, k) => Number(k === i)));
const models = (near: number[], likes: string) => ({
  vectors: own,
  embed: async () => {
    const v = new Float32Array(passages.length);
    near.forEach((i, rank) => (v[i] = near.length - rank));
    return v;
  },
  rerank: async (_: string, texts: string[]) => texts.map((t) => Number(t.includes(likes))),
});

test("the passage the reranker likes comes first, with its whole article and the line to mark", async () => {
  const rest = passages.findIndex((p) => p.id === "4857/68");
  const overtime = passages.findIndex((p) => p.line.startsWith("Fazla saatlerle çalışmak için"));
  const [first] = await search("soru", models([rest, overtime], "Fazla saatlerle"));
  assert.equal(first.article.id, "4857/41");
  assert.equal(first.article.text.split("\n")[first.line], "Fazla saatlerle çalışmak için işçinin onayının alınması gerekir.");
});

test("only the 40 nearest passages are read again, and at most five articles shown, each once", async () => {
  let read = 0;
  const m = models(passages.map((_, i) => i).filter((i) => i % 9 === 0), "x");
  const found = await search("soru", { ...m, rerank: async (q, texts) => ((read = texts.length), m.rerank(q, texts)) });
  assert.equal(read, 40);
  assert.equal(found.length, 5);
  assert.equal(new Set(found.map((f) => f.article.id)).size, 5);
});

test("every answer names the laws searched and shows footnotes, where this year's amounts are", async () => {
  const text = describe(await search("soru", models([passages.findIndex((p) => p.id === "6502/68")], "x")));
  for (const n of ["4857", "6502", "6698", "aday"]) assert.ok(SCOPE.includes(n));
  assert.ok(text.includes(SCOPE) && text.includes("1/1/2026") && describe([]).includes(SCOPE));
});

test("the saved vectors are of these passages and unit length; others are refused", () => {
  const saved = vectors();
  assert.equal(saved.length, passages.length);
  for (const v of saved) assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-3);
  assert.throws(() => unpack(Buffer.alloc(32 + 384), ["a passage"]), /npm run vectors/);
  const v = Float32Array.from({ length: 384 }, (_, i) => (i % 2 ? -1 : 1) / Math.sqrt(384));
  assert.ok(unpack(pack([v], ["a"]), ["a"])[0].every((x, i) => Math.abs(x - v[i]) < 0.01));
});

test("the gate closes when recall falls below the baseline, and only then", () => {
  assert.deepEqual([23, 24, 25].map((hits) => gate(hits, { recallAt5: 24, of: 28 }, 28).open), [false, true, true]);
});

test("an article takes its best passage's score", () => {
  assert.deepEqual(byBest<{ id: string }>([1, 5, 3], [{ id: "a" }, { id: "b" }, { id: "a" }]), [{ id: "b", score: 5 }, { id: "a", score: 3 }]);
});

test("a line that only notes a repeal or annulment isn't a passage", () => {
  for (const p of passages) assert.doesNotMatch(p.line, /^(\(\d+\) )?\([^()]*(Mülga|İptal)[^()]*\)$/);
});

test("exactly one line is marked, even where an article repeats itself", async () => {
  const lines = passages.filter((p) => p.id === "6502/77").map((p) => p.line);
  const twice = lines.find((l, i) => lines.indexOf(l) !== i)!;
  const text = describe(await search("soru", models([passages.findIndex((p) => p.id === "6502/77" && p.line === twice)], twice)));
  assert.equal(text.split("\n").filter((l) => l.startsWith("  > ")).length, 5);
});

test("a question too long for the reranker, or with no words, is refused; so is a broken score", async () => {
  const m = models([0], "x");
  await assert.rejects(search("a".repeat(301), m), /300/);
  await assert.rejects(search(" ?? ", m), /soru/);
  await assert.rejects(search("soru", { ...m, rerank: async (_, t) => t.map(() => NaN) }), /puan/);
});

test("a gate over another number of questions stays shut", () => {
  assert.equal(gate(24, { recallAt5: 24, of: 28 }, 24).open, false);
});
