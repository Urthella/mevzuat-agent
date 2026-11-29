// Writes data/vectors.bin. Run after data/corpus.json changes: npm run vectors
import { writeFileSync } from "node:fs";
import { passages } from "../src/corpus.ts";
import { embed } from "../src/embed.ts";
import { FILE, pack } from "../src/vectors.ts";

const texts = passages.map((p) => p.text);
writeFileSync(FILE, pack(await embed("passage", texts), texts));
