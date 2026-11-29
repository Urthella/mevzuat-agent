// Finds candidate articles: e5's 40 nearest passages, read again by a reranker. It shows the law
// and never states an answer: no score measured here tells whether these laws hold one.
import { articles, fetched, passages } from "./corpus.ts";
import type { Article } from "./parse.ts";
import { dot } from "./vectors.ts";

export const SCOPE = `Yalnızca 4857 (İş), 6502 (Tüketici) ve 6698 (KVKK) sayılı kanunlarda arandı; metinler ${fetched} tarihinde alındı. Bunlar aday maddelerdir: cevap başka bir kanunda veya yönetmelikte olabilir. Hukuki tavsiye değildir.`;
const NEAR = 40;
const SHOWN = 5;

export interface Models {
  vectors: Float32Array[];
  embed(question: string): Promise<Float32Array>;
  rerank(question: string, texts: string[]): Promise<number[]>;
}

export interface Found {
  article: Article;
  /** The line that matched best: where to start reading, not the answer. */
  line: string;
  score: number;
}

const byId = new Map(articles.map((a) => [a.id, a]));

export async function search(question: string, models: Models): Promise<Found[]> {
  const asked = await models.embed(question);
  const near = models.vectors
    .map((v, i) => ({ i, s: dot(asked, v) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, NEAR)
    .map(({ i }) => passages[i]);
  const scores = await models.rerank(question, near.map((p) => p.text));
  const best = new Map<string, Found>();
  near.forEach((p, k) => {
    if (scores[k] > (best.get(p.id)?.score ?? -Infinity)) best.set(p.id, { article: byId.get(p.id)!, line: p.line, score: scores[k] });
  });
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, SHOWN);
}

export function describe(found: Found[]): string {
  const parts = found.map(({ article: a, line }, i) => {
    const text = a.text.split("\n").map((l) => `${l === line ? "  > " : "    "}${l}`);
    return [`${i + 1}. ${a.id} ${a.heading}`, ...text, ...a.footnotes.map((f) => `    dipnot: ${f}`)].join("\n");
  });
  return [...parts, SCOPE].join("\n\n");
}
