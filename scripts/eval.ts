// Compares search setups on the golden set. Looks only at the tuning questions; the held-out ones
// need --held-out, which is for one final measurement.
import { writeFileSync } from "node:fs";
import { Bm25, stem5, tokenize } from "../src/bm25.ts";
import { articles, byBest, passages } from "../src/corpus.ts";
import { golden } from "../src/golden.ts";
import { embed } from "../src/embed.ts";
import { auc, measure, rrf } from "../src/metrics.ts";
import { type Reranker, reranker } from "../src/rerank.ts";
import { search } from "../src/search.ts";
import { dot } from "../src/e5.ts";
import { vectors as saved } from "../src/vectors.ts";

const split = process.argv.includes("--held-out") ? "test" : "tune";
const questions = golden.filter((q) => q.split === split);
const whole = articles.map((a) => ({ id: a.id, text: `${a.heading}\n${a.text}` }));
type Ranking = { id: string; score: number }[];
const lexical = (docs: typeof whole, words: typeof tokenize) => { const b = new Bm25(docs.map((d) => d.text), words); return (q: string): Ranking => byBest(b.scores(q), docs).filter((r) => r.score > 0); };
const vectors = saved();
const asked = new Map<string, Float32Array>();
for (const q of questions) asked.set(q.soru, (await embed("query", [q.soru]))[0]);
const dense = (q: string): Ranking => byBest(vectors.map((v) => dot(asked.get(q)!, v)), passages);
const join = (...fs: ((q: string) => Ranking)[]) => (q: string): Ranking => rrf(fs.map((f) => f(q).slice(0, 50).map((r) => r.id))).map((id, i) => ({ id, score: -i }));
const stemmed = lexical(whole, stem5);
const stemmedPassages = lexical(passages, stem5);
const setups: Record<string, (q: string) => Ranking> = {
  "bm25 article": lexical(whole, tokenize), "bm25 article stem5": stemmed, "bm25 passage stem5": stemmedPassages,
  "e5 passage": dense, "bm25 article + e5": join(stemmed, dense), "bm25 both + e5": join(stemmed, stemmedPassages, dense),
};
for (const name of ["mmarco", "bge"] satisfies Reranker[]) {
  const score = await reranker(name);
  const began = Date.now();
  const ranked = new Map<string, Ranking>();
  for (const q of questions) {
    const found = await search(q.soru, { vectors, embed: async () => asked.get(q.soru)!, rerank: score });
    ranked.set(q.soru, found.map((f) => ({ id: f.article.id, score: f.score })));
  }
  setups[`e5 + ${name}`] = (q) => ranked.get(q)!;
  console.log(`${name}: ${((Date.now() - began) / questions.length / 1000).toFixed(1)} s a question`);
}
const rows = Object.entries(setups).map(([name, f]) => {
  const m = measure(questions.filter((q) => q.madde).map((q) => ({ want: q.madde!, got: f(q.soru).map((r) => r.id) })));
  const misses = questions.filter((q) => q.madde && !f(q.soru).slice(0, 5).some((r) => r.id === q.madde)).map((q) => q.id);
  return { name, ...m, misses };
});
for (const r of rows) console.log(`${r.name.padEnd(20)} R@1 ${r.r1.toFixed(3)} R@3 ${r.r3.toFixed(3)} R@5 ${r.r5.toFixed(3)} MRR ${r.mrr.toFixed(3)}${split === "tune" ? `  misses ${r.misses.join(" ")}` : ""}`);
// Can a score alone tell a trap from a question with an answer? 0.5 is a coin toss, 1 always.
for (const name of ["bm25 article stem5", "e5 passage", "e5 + mmarco", "e5 + bge"]) {
  const top = (trap: boolean) => questions.filter((q) => !!q.tuzak === trap).map((q) => setups[name](q.soru)[0]?.score ?? 0);
  const [answers, traps] = [top(false), top(true)];
  console.log(`${name}: trap AUC ${auc(answers, traps).toFixed(3)}; traps ${traps.map((t) => t.toFixed(3)).join(" ")}; lowest answer ${Math.min(...answers).toFixed(3)}`);
}
if (process.argv.includes("--save")) writeFileSync(new URL(`../golden/report-${split}.json`, import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
