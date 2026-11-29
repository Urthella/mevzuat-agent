import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { articles, fetched } from "../src/corpus.ts";
import { addressOf, articleAt, articleHtml, called, candidatesHtml, MARK, perQuestion, titleOf } from "../web/view.ts";

const overtime = articles.find((a) => a.id === "4857/41")!;
const count = (html: string, part: string) => html.split(part).length - 1;

test("an article is shown whole with its footnotes, and the marked line says it may not be the answer", () => {
  const html = articleHtml(overtime, 2);
  assert.equal(count(html, "<p"), overtime.text.split("\n").length + overtime.footnotes.length);
  assert.equal(count(html, MARK), 1);
  assert.match(MARK, /Cevap olmayabilir/);
  assert.ok(html.indexOf(MARK) < html.indexOf("yüzde yirmibeş") && html.indexOf(MARK) > html.indexOf("yüzde elli"));
});

test("an article opened without a search has no mark", () => {
  assert.equal(count(articleHtml(overtime), MARK), 0);
});

test("text from the law can't become markup", () => {
  const html = articleHtml({ ...overtime, heading: "<b>x", text: 'a < b & "c"\n<img src=x>', footnotes: ["<i>"] }, 1);
  assert.doesNotMatch(html, /<img|<i>|<b>x/);
  assert.ok(html.includes("a &lt; b &amp; "));
});

test("the list links each candidate with its law, and only the open one is current", () => {
  const html = candidatesHtml([{ id: "4857/41", line: 2 }, { id: "6502/48", line: 0 }], "6502/48");
  assert.equal(count(html, "<li"), 2);
  assert.equal(count(html, 'aria-current="true"'), 1);
  assert.ok(html.indexOf("aria-current") > html.indexOf("Fazla çalışma ücreti"));
  assert.ok(html.includes("İş Kanunu") && html.includes("Tüketici"));
});

test("an article with no heading of its own is called by its kind and number", () => {
  const bare = articles.find((a) => a.id === "6698/geçici-2")!;
  assert.equal(titleOf(bare), "Geçici madde 2");
  assert.equal(titleOf(overtime), "Fazla çalışma ücreti");
  assert.ok(candidatesHtml([{ id: bare.id, line: 0 }]).includes("Geçici madde 2"));
});

test("the page names the day the laws were fetched", () => {
  const day = new Date(fetched).toLocaleDateString("tr", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  for (const f of ["static/index.html", "report.html"]) assert.ok(readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8").includes(day));
});

test("a number keeps its letter: 47/A isn't 47", () => {
  assert.deepEqual(["6502/47/A", "4857/geçici-1", "4857/ek-2"].map(called), ["47/A", "Geçici 1", "Ek 2"]);
});

test("an address leads to its article, Turkish letters too; a wrong or repealed one to none", () => {
  for (const id of ["4857/41", "6698/geçici-1"]) if (articles.some((a) => a.id === id)) assert.equal(articleAt(addressOf(id))?.id, id);
  for (const bad of ["", "#", "#4857/9999", "#4857/33", "#%E0%A4%A"]) assert.equal(articleAt(bad), undefined);
});

test("each question's outcome under two setups comes from the misses the report names", () => {
  const rows = perQuestion([{ id: "a", soru: "?" }, { id: "b", soru: "!" }], { misses: ["a", "b"] }, { misses: ["b"] });
  assert.deepEqual(rows.map((r) => [r.before, r.after]), [[false, true], [false, false]]);
});
