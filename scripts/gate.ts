// CI's merge gate: the real models on the tuning questions. --update writes a new baseline.
import { readFileSync, writeFileSync } from "node:fs";
import { golden } from "../src/corpus.ts";
import { gate } from "../src/gate.ts";
import { models } from "../src/models.ts";
import { search } from "../src/search.ts";

const FILE = new URL("../golden/baseline.json", import.meta.url);
const m = await models();
const questions = golden.filter((q) => q.split === "tune" && q.madde);
const missed: string[] = [];
let lines = 0;
for (const q of questions) {
  const found = (await search(q.soru, m)).find((f) => f.article.id === q.madde);
  if (!found) missed.push(q.id);
  else if (found.line.includes(q.alinti!)) lines++;
}
const hits = questions.length - missed.length;
if (process.argv.includes("--update")) writeFileSync(FILE, `${JSON.stringify({ recallAt5: hits, of: questions.length })}\n`);
const result = gate(hits, JSON.parse(readFileSync(FILE, "utf8")).recallAt5);
console.log(`${result.text}, of ${questions.length}; missed ${missed.join(" ")}; marked line right in ${lines} of ${hits}`);
process.exitCode = result.open ? 0 : 1;
