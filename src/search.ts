// Finds candidate articles: e5's 40 nearest passages, read again by a reranker. It shows the law
// and never states an answer: no score measured here tells whether these laws hold one.
import { articles, byBest, fetched, passages } from "./corpus.ts";
import type { Article } from "./parse.ts";
import { dot } from "./e5.ts";

export const SCOPE = `Yalnızca 4857 (İş), 6502 (Tüketici) ve 6698 (KVKK) sayılı kanunlarda arandı; metinler ${fetched} tarihinde alındı. Bunlar aday maddelerdir: cevap başka bir kanunda veya yönetmelikte olabilir. Hukuki tavsiye değildir.`;
const NEAR = 40;
export const SHOWN = 5;
/** The reranker reads 384 tokens of question and passage together: a long question pushes the law out. */
export const LONGEST = 300;

export interface Models {
  vectors: Float32Array[];
  embed(question: string): Promise<Float32Array>;
  rerank(question: string, texts: string[]): Promise<number[]>;
}

export interface Found {
  article: Article;
  /** The line of its text that matched best: where to start reading, not the answer. */
  line: number;
  score: number;
}

const byId = new Map(articles.map((a) => [a.id, a]));

export async function search(question: string, models: Models): Promise<Found[]> {
  if (question.length > LONGEST) throw new Error(`soru en fazla ${LONGEST} karakter olabilir`);
  if (!/\p{L}/u.test(question)) throw new Error("bir soru yazın");
  const asked = await models.embed(question);
  const near = models.vectors
    .map((v, i) => ({ i, s: dot(asked, v) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, NEAR)
    .map(({ i }) => passages[i]);
  const scores = await models.rerank(question, near.map((p) => p.text));
  if (!scores.every(Number.isFinite)) throw new Error("model geçersiz bir puan verdi");
  return byBest(scores, near).slice(0, SHOWN).map((p) => ({ article: byId.get(p.id)!, line: p.at, score: p.score }));
}

export interface Shown { id: string; heading: string; lines: string[]; line: number; footnotes: string[] }
export const shown = ({ article: a, line }: Found): Shown => ({ id: a.id, heading: a.heading, lines: a.text.split("\n"), line, footnotes: a.footnotes });

export const layout = (laws: Shown[]): string =>
  laws.map((a, i) => [`${i + 1}. ${a.id} ${a.heading}`, ...a.lines.map((l, at) => `${at === a.line ? "  > " : "    "}${l}`), ...a.footnotes.map((f) => `    dipnot: ${f}`)].join("\n")).join("\n\n");

export const describe = (found: Found[]): string => [layout(found.map(shown)), SCOPE].filter(Boolean).join("\n\n");
