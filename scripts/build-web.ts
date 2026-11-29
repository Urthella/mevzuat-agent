// Builds the static pages into dist/.
import { createHash } from "node:crypto";
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { vectors } from "../src/vectors.ts";
import { reportPage } from "../web/report.ts";

const at = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
// The browser can't check the hash: refuse here to ship vectors of other passages.
vectors();
rmSync(at("dist"), { recursive: true, force: true });
mkdirSync(at("dist"), { recursive: true });
// Named after what they hold, so a page from one deploy never meets a file from another.
const VECTORS = createHash("sha256").update(readFileSync(at("data/vectors.bin"))).digest("hex").slice(0, 8);
const ORT: string = JSON.parse(readFileSync(at("node_modules/onnxruntime-web/package.json"), "utf8")).version;
await build({
  define: { VECTORS: JSON.stringify(VECTORS), ORT: JSON.stringify(ORT) },
  entryPoints: ["worker", "desk"].map((f) => at(`web/${f}.ts`)),
  outdir: at("dist"), bundle: true, format: "esm", minify: true, target: "es2022", platform: "browser", legalComments: "inline",
  plugins: [{ name: "browser hub", setup: (b) => b.onResolve({ filter: /\/hub\.ts$/ }, () => ({ path: at("web/hub.ts") })) }],
});
cpSync(at("web/static"), at("dist"), { recursive: true });
writeFileSync(at("dist/eval.html"), reportPage());
copyFileSync(at("data/vectors.bin"), at(`dist/vectors-${VECTORS}.bin`));
copyFileSync(at("LICENSE"), at("dist/LICENSE.txt"));
// What the bundle carries of others' work goes out with its licence.
copyFileSync(at("node_modules/@huggingface/transformers/LICENSE"), at("dist/LICENSE-transformers.txt"));
for (const e of ["mjs", "wasm"]) copyFileSync(at(`node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.${e}`), at(`dist/ort-${ORT}.${e}`));
