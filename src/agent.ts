// A small model on the user's own computer helps the search: it words the question other ways and moves
// the mark. Both come back as numbers or search words; nothing it writes is ever shown.
import { rrf } from "./metrics.ts";
import type { Shown } from "./search.ts";

export type Law = Shown;
export type Ask = (prompt: string, kind: "wordings" | "line") => Promise<unknown>;

const WORDINGS = 2;
const SHOWN = 5;
const LONGEST = 300;
/** Characters of an article the model reads: about 4000 tokens, half its context. */
const BUDGET = 12_000;

/** Numbered lines within a budget: long lines are cut, none is dropped. */
export function fit(lines: string[], budget: number): string {
  const numbered = (most: number) => lines.map((l, i) => `${i + 1}. ${l.length > most ? `${l.slice(0, most)}…` : l}`).join("\n");
  let most = Math.max(0, ...lines.map((l) => l.length));
  while (most > 0 && numbered(most).length > budget) most = Math.floor(most * 0.9);
  return numbered(most);
}

export async function answer(question: string, kept: string[], search: (q: string) => Promise<Law[]>, ask: Ask): Promise<Law[]> {
  const rankings = [await search(question)];
  const try_ = (prompt: string, kind: "wordings" | "line") => ask(prompt, kind).catch(() => undefined) as Promise<any>;

  const about = kept.length ? `Soran kişi hakkında:\n${kept.join("\n")}\n\n` : "";
  const said = (await try_(`${about}Soru: ${question}\n\nBu soruyu bir kanun metninde aramak için, kanunun kullanacağı resmî sözcüklerle en çok ${WORDINGS} kısa arama yaz. Cevap verme.`, "wordings"))?.aramalar;
  const words = (Array.isArray(said) ? said : []).filter((s): s is string => typeof s === "string" && s.trim() !== "" && s.length <= LONGEST && s.trim() !== question.trim());
  for (const w of [...new Set(words.map((s) => s.trim()))].slice(0, WORDINGS)) {
    try {
      rankings.push(await search(w));
    } catch {
      // A wording the search refuses is only a lost extra.
    }
  }
  // The question's own mark wins over a wording's.
  const byId = new Map(rankings.toReversed().flat().map((l) => [l.id, l]));
  const top = rrf(rankings.map((r) => r.map((l) => l.id))).slice(0, SHOWN).map((id) => byId.get(id)!);

  const marked: Law[] = [];
  for (const law of top) {
    const n = (await try_(`Soru: ${question}\n\n${law.heading}\n${fit(law.lines, BUDGET)}\n\nSoruya en yakın genel kuralı içeren satırın numarası? İstisnayı veya özel durumu seçme.`, "line"))?.satir;
    marked.push(Number.isInteger(n) && n >= 1 && n <= law.lines.length ? { ...law, line: n - 1 } : law);
  }
  return marked;
}
