// Builds the static pages into dist/.
import { copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { vectors } from "../src/vectors.ts";
import { reportPage } from "../web/report.ts";

const at = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
// The browser can't check the hash: refuse here to ship vectors of other passages.
vectors();
rmSync(at("dist"), { recursive: true, force: true });
mkdirSync(at("dist"), { recursive: true });
await build({
  entryPoints: ["worker", "desk"].map((f) => at(`web/${f}.ts`)),
  outdir: at("dist"), bundle: true, format: "esm", minify: true, target: "es2022", platform: "browser", legalComments: "none",
  plugins: [{ name: "browser hub", setup: (b) => b.onResolve({ filter: /\/hub\.ts$/ }, () => ({ path: at("web/hub.ts") })) }],
});
cpSync(at("web/static"), at("dist"), { recursive: true });
writeFileSync(at("dist/eval.html"), reportPage());
copyFileSync(at("data/vectors.bin"), at("dist/vectors.bin"));
for (const e of ["mjs", "wasm"]) copyFileSync(at(`node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.${e}`), at(`dist/ort.${e}`));
