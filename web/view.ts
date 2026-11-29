// What the pages show, as text: no browser needed.
import { articles } from "../src/corpus.ts";
import type { Article } from "../src/parse.ts";

export interface Candidate { id: string; line: number }

export const MARK = "Soruya en çok benzeyen yer. Cevap olmayabilir, maddenin tamamını okuyun.";
export const LAWS: Record<string, string> = { "4857": "İş Kanunu", "6502": "Tüketicinin Korunması Hakkında Kanun", "6698": "Kişisel Verilerin Korunması Kanunu" };

const byId = new Map(articles.map((a) => [a.id, a]));
const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ESCAPES[c]);
/** "41", or "Geçici 1" and "Ek 2". */
export const called = (id: string) => id.slice(id.indexOf("/") + 1).replace("-", " ").replace(/^./, (c) => c.toLocaleUpperCase("tr"));
export const titleOf = (a: Article) => a.heading || (/^\d/.test(called(a.id)) ? `Madde ${called(a.id)}` : called(a.id).replace(" ", " madde "));
export const addressOf = (id: string) => `#${id}`;

export function articleAt(hash: string): Article | undefined {
  try {
    return byId.get(decodeURIComponent(hash.slice(1)));
  } catch {
    return undefined;
  }
}

export function articleHtml(a: Article, marked?: number): string {
  const lines = a.text.split("\n").map((l, at) => (at === marked ? `<div class="mark" id="isaret"><strong>${MARK}</strong><p>${esc(l)}</p></div>` : `<p>${esc(l)}</p>`));
  const notes = a.footnotes.length ? `<footer><h3>Dipnotlar</h3>${a.footnotes.map((f) => `<p>${esc(f)}</p>`).join("")}</footer>` : "";
  return lines.join("") + notes;
}

export function candidatesHtml(found: Candidate[], open?: string): string {
  return found.map(({ id }) => `<li><a data-law="${id.split("/")[0]}" href="${esc(addressOf(id))}"${id === open ? ' aria-current="true"' : ""}><b>${esc(called(id))}</b><span>${esc(titleOf(byId.get(id)!))}<small>${LAWS[id.split("/")[0]]}</small></span></a></li>`).join("");
}

export const perQuestion = (questions: { id: string; soru: string }[], before: { misses: string[] }, after: { misses: string[] }) =>
  questions.map((q) => ({ soru: q.soru, before: !before.misses.includes(q.id), after: !after.misses.includes(q.id) }));
