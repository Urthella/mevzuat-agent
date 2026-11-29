// Writes data/corpus.json from the saved official pages. Run: npm run corpus
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { parseLaw } from "../src/parse.ts";

/** The day the pages in data/raw were fetched from mevzuat.gov.tr. */
const FETCHED = "2026-11-29";
const articles = [4857, 6502, 6698].flatMap((n) => parseLaw(n, gunzipSync(readFileSync(new URL(`../data/raw/${n}.htm.gz`, import.meta.url))).toString()));
writeFileSync(new URL("../data/corpus.json", import.meta.url), `${JSON.stringify({ fetched: FETCHED, articles }, null, 1)}\n`);
console.log(`${articles.length} articles`);
