import assert from "node:assert/strict";
import { test } from "node:test";
import { answer, fit, type Law } from "../src/agent.ts";

const laws: Law[] = [{ id: "4857/41", heading: "Fazla çalışma ücreti", lines: ["bir", "iki", "üç"], line: 2, footnotes: [] }, { id: "4857/53", heading: "İzin", lines: ["dört"], line: 0, footnotes: [] }];
const searches = (seen: string[] = []) => async (q: string) => { seen.push(q); return q === "fazla çalışma ücreti" ? [laws[0]] : [laws[1], laws[0]]; };

test("the model's other wordings are searched too", async () => {
  const seen: string[] = [];
  const r = await answer("mesai?", [], searches(seen), async (_p, kind) => (kind === "wordings" ? { aramalar: ["fazla çalışma ücreti"] } : { satir: 1 }));
  assert.deepEqual(seen, ["mesai?", "fazla çalışma ücreti"]);
  assert.equal(r.length, 2);
});

test("wordings can't push out the question's own first three, however they agree", async () => {
  const law = (n: number): Law => ({ id: `4857/${n}`, heading: "", lines: ["x"], line: 0, footnotes: [] });
  const r = await answer("mesai?", [], async (q) => (q === "mesai?" ? [1, 2, 3, 4, 5].map(law) : [6, 7, 8, 9, 10].map(law)), async (_p, kind) => (kind === "wordings" ? { aramalar: ["a", "b"] } : {}));
  assert.deepEqual(r.slice(0, 3).map((l) => l.id), ["4857/1", "4857/2", "4857/3"]);
  assert.equal(r.length, 5);
});

test("kept facts fit a budget too, the newest first", async () => {
  let prompt = "";
  await answer("mesai?", ["yeni", ...Array.from({ length: 999 }, () => "x".repeat(300))], searches(), async (p, kind) => { if (kind === "wordings") prompt = p; return {}; });
  assert.ok(prompt.length < 3000 && prompt.includes("yeni"));
});

test("the model only moves the mark; nothing it writes is shown", async () => {
  const r = await answer("mesai?", [], searches(), async (_p, kind) => (kind === "wordings" ? { aramalar: [] } : { satir: 1, yorum: "hakkınız 26 gün" }));
  assert.deepEqual(r.map((a) => [a.id, a.line]), [["4857/53", 0], ["4857/41", 0]]);
  assert.ok(!JSON.stringify(r).includes("26 gün"));
});

test("a line that isn't there, or broken output, leaves the search's own mark", async () => {
  for (const bad of [{ satir: 99 }, { satir: 0 }, { satir: 1.5 }, { satir: "2" }, {}, null]) {
    const r = await answer("mesai?", [], searches(), async (_p, kind) => (kind === "wordings" ? { aramalar: "x" } : bad));
    assert.equal(r.find((a) => a.id === "4857/41")!.line, 2);
  }
});

test("with no model running the search's result still comes", async () => {
  const r = await answer("mesai?", [], searches(), async () => { throw new Error("ECONNREFUSED"); });
  assert.deepEqual(r.map((a) => a.line), [0, 2]);
});

test("at most two other wordings, none empty, too long or the question again", async () => {
  const seen: string[] = [];
  await answer("mesai?", [], searches(seen), async (_p, kind) => (kind === "wordings" ? { aramalar: ["mesai?", " ", "x".repeat(301), "a", "b", "c"] } : { satir: 1 }));
  assert.deepEqual(seen, ["mesai?", "a", "b"]);
});

test("a wording the search refuses doesn't lose the question's own results", async () => {
  const r = await answer("mesai?", [], async (q) => { if (q === "??") throw new Error("bir soru yazın"); return laws; }, async (_p, kind) => (kind === "wordings" ? { aramalar: ["??"] } : { satir: 1 }));
  assert.equal(r.length, 2);
});

test("what the user chose to keep reaches the model, and the question itself failing is an error", async () => {
  let prompt = "";
  await answer("mesai?", ["Dört yıldır çalışıyorum"], searches(), async (p, kind) => { if (kind === "wordings") prompt = p; return {}; });
  assert.ok(prompt.includes("Dört yıldır çalışıyorum"));
  await assert.rejects(answer("??", [], async () => { throw new Error("bir soru yazın"); }, async () => ({})), /soru/);
});

test("a long article fits the budget with every line still there and numbered", () => {
  const text = fit(["kısa", "x".repeat(5000), "y".repeat(5000)], 1000);
  assert.ok(text.length <= 1000);
  for (const n of ["1. kısa", "2. x", "3. y"]) assert.ok(text.includes(n));
  assert.equal(fit(["a", "b"], 1000), "1. a\n2. b");
});
