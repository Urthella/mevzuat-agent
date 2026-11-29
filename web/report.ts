// The evaluation page, written out when the site is built.
import { readFileSync } from "node:fs";
import { golden } from "../src/golden.ts";
import { esc, perQuestion } from "./view.ts";

interface Row { name: string; r1: number; r5: number; misses: string[] }
const read = (f: string) => JSON.parse(readFileSync(new URL(`../golden/${f}`, import.meta.url), "utf8"));
const NAMES: [string, string][] = [["bm25 article", "BM25, bütün sözcükler"], ["bm25 article stem5", "BM25, sözcüğün ilk beş harfi"], ["e5 passage", "e5 gömmeleri"], ["bm25 article + e5", "BM25 ve e5 birlikte"], ["e5 + mmarco", "e5, mmarco yeniden okur (kullanılan)"], ["e5 + bge", "e5, bge yeniden okur"]];

export function reportPage(): string {
  const rows: Row[] = read("report-tune.json");
  const asked = golden.filter((q) => q.split === "tune" && q.madde);
  const of = (name: string) => rows.find((r) => r.name === name)!;
  const n = (x: number) => Math.round(x * asked.length);
  const used = of("e5 + mmarco");
  const table = NAMES.map(([key, label]) => `<tr${key === used.name ? ' class="used"' : ""}><td>${label}</td><td class="n">${n(of(key).r1)}</td><td class="n">${n(of(key).r5)}</td></tr>`).join("");
  const { five, line } = read("report-agent-tune.json").find((r: { name: string }) => r.name === "search alone");
  const yes = (b: boolean) => (b ? "<td>buldu</td>" : '<td class="no">bulamadı</td>');
  const each = perQuestion(asked, of("bm25 article"), used).map((q) => `<tr><td>${esc(q.soru)}</td>${yes(q.before)}${yes(q.after)}</tr>`).join("");
  return readFileSync(new URL("./report.html", import.meta.url), "utf8")
    .replaceAll("{{hits}}", String(n(used.r5))).replaceAll("{{of}}", String(asked.length)).replaceAll("{{five}}", String(five)).replaceAll("{{line}}", String(line)).replace("{{table}}", () => table).replace("{{each}}", () => each);
}
