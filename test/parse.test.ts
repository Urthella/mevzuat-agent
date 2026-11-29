import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { parseLaw } from "../src/parse.ts";

const law = (n: number) => parseLaw(n, gunzipSync(readFileSync(new URL(`../data/raw/${n}.htm.gz`, import.meta.url))).toString());
const find = (n: number, id: string) => law(n).find((a) => a.id === `${n}/${id}`)!;

test("every article number is there once, and nothing else", () => {
  for (const [n, last, extra] of [[4857, 122, ["ek-1", "ek-2", "ek-3", ...Array.from({ length: 12 }, (_, i) => `geçici-${i + 1}`)]], [6502, 88, ["47/A", "57/A", "73/A", "77/A", "geçici-1", "geçici-2", "geçici-3"]], [6698, 33, ["geçici-1", "geçici-2", "geçici-3"]]] as const) {
    const ids = law(n).map((a) => a.id.slice(5));
    assert.deepEqual([...ids].sort(), [...Array.from({ length: last }, (_, i) => String(i + 1)), ...extra].sort());
  }
});

test("a heading belongs to the article after it", () => {
  assert.equal(find(6502, "48").heading, "Mesafeli sözleşmeler");
  assert.equal(find(6502, "12").heading, "Zamanaşımı");
  assert.ok(!find(6502, "47/A").text.includes("Mesafeli sözleşmeler"));
  assert.ok(!find(6502, "7").text.includes("ÜÇÜNCÜ KISIM"));
});

test("text survives: lists, an article with no dash, and the last one without the amendment table", () => {
  assert.match(find(4857, "17").text, /d\) İşi üç yıldan fazla sürmüş işçi için.*\nfeshedilmiş sayılır\.$|feshedilmiş sayılır\./s);
  assert.equal(find(4857, "87").repealed, true);
  assert.equal(find(4857, "33").repealed, true, "printed with a space: (Mülga : ...)");
  assert.equal(find(4857, "53").repealed, false);
  assert.equal(find(4857, "122").text, "Madde 122 - Bu Kanun hükümlerini Bakanlar Kurulu yürütür.");
});

test("footnotes come with the article that cites them, and their marks leave its text", () => {
  const fines = find(6698, "18");
  assert.ok(fines.footnotes.some((f) => f.includes("7499 sayılı Kanunun 35 inci maddesi")));
  for (const n of [4857, 6502, 6698]) for (const a of law(n)) assert.doesNotMatch(a.text + a.heading, /\(…\)\d|\[\d+\]|&[a-z]+;|<|�/);
});

test("tables and transition notes after the last article stay out, and so does a bare footnote digit", () => {
  assert.equal(find(6502, "88").text, "MADDE 88- (1) Bu Kanun hükümlerini Bakanlar Kurulu yürütür.");
  assert.ok(!find(6698, "33").text.includes("CETVEL"));
  assert.match(find(6502, "48").text, /yönetmelikle belirlenir\.$/);
});

test("the saved corpus is what the parser makes of the saved pages", () => {
  const saved = JSON.parse(readFileSync(new URL("../data/corpus.json", import.meta.url), "utf8"));
  assert.deepEqual(saved.articles, [4857, 6502, 6698].flatMap(law));
});
