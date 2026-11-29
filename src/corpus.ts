import { readFileSync } from "node:fs";
import type { Article } from "./parse.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
/** Articles in force: a repealed one is never an answer. */
export const articles = (read("../data/corpus.json").articles as Article[]).filter((a) => !a.repealed);
export interface Question { id: string; split: "tune" | "test"; soru: string; madde?: string; alinti?: string; tuzak?: string }
export const golden: Question[] = read("../golden/golden.json");

/** An article's lines, each with its heading, for matching one rule rather than the whole article. */
export const passages = articles.flatMap((a) => a.text.split("\n").map((l) => ({ id: a.id, text: `${a.heading}: ${l}` })));
/** Article ids by their best passage's score. */
export function byBest(scores: number[], of: { id: string }[] = passages): { id: string; score: number }[] {
  const best = new Map<string, number>();
  scores.forEach((s, i) => best.set(of[i].id, Math.max(best.get(of[i].id) ?? -Infinity, s)));
  return [...best].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
}
