// Does the small model help? The agent against the search alone, on the tuning questions. Needs llama-server.
import { writeFileSync } from "node:fs";
import { answer } from "../src/agent.ts";
import { golden } from "../src/golden.ts";
import { asker } from "../src/llm.ts";
import { models } from "../src/models.ts";
import { search, type Shown, shown } from "../src/search.ts";

const ask = asker();
const held = process.argv.includes("--held-out");
const questions = golden.filter((q) => q.split === (held ? "test" : "tune") && q.madde);
const m = await models();
const find = async (q: string) => (await search(q, m)).map(shown);
const setups: Record<string, (q: string) => Promise<Shown[]>> = {
  "search alone": find,
  "the model moves the mark": (q) => answer(q, [], find, (p, kind) => (kind === "line" ? ask(p, kind) : Promise.reject(new Error("off")))),
  "the model words the question too": (q) => answer(q, [], find, ask),
};
const rows = [];
for (const [name, run] of Object.entries(setups)) {
  let [first, five, line] = [0, 0, 0];
  const began = Date.now();
  for (const q of questions) {
    const got = await run(q.soru);
    const at = got.findIndex((l) => l.id === q.madde);
    if (at === 0) first++;
    if (at >= 0) five++;
    if (at >= 0 && got[at].lines[got[at].line].includes(q.alinti!)) line++;
  }
  const row = { name, of: questions.length, first, five, line, seconds: Math.round((Date.now() - began) / questions.length / 100) / 10 };
  rows.push(row);
  console.log(row);
}
if (process.argv.includes("--save")) writeFileSync(new URL(`../golden/report-agent-${held ? "test" : "tune"}.json`, import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
