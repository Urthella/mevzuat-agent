import { readFileSync } from "node:fs";
import type { Article } from "./parse.ts";

const corpus: { fetched: string; articles: Article[] } = JSON.parse(readFileSync(new URL("../data/corpus.json", import.meta.url), "utf8"));
export const fetched = corpus.fetched;
/** Articles in force: a repealed one is never an answer. */
export const articles = corpus.articles.filter((a) => !a.repealed);

const NOTE = /^(\(\d+\) )?\([^()]*(Mülga|İptal)[^()]*\)$/;
/** An article's lines, each with its heading, for matching one rule rather than the whole article. */
export const passages = articles.flatMap((a) => a.text.split("\n").flatMap((line, at) => (NOTE.test(line) ? [] : [{ id: a.id, at, line, text: `${a.heading}: ${line}` }])));

/** Articles by their best passage's score. */
export function byBest<P extends { id: string }>(scores: number[], of: P[]): (P & { score: number })[] {
  const best = new Map<string, P & { score: number }>();
  scores.forEach((score, i) => {
    if (score > (best.get(of[i].id)?.score ?? -Infinity)) best.set(of[i].id, { ...of[i], score });
  });
  return [...best.values()].sort((a, b) => b.score - a.score);
}
