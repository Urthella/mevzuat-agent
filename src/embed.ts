// multilingual-e5-small (MIT, intfloat), 8-bit, on the CPU: free, offline after the first download.
import { type FeatureExtractionPipeline, env, pipeline } from "@huggingface/transformers";

/** Pinned: another revision would make other vectors. */
const REVISION = "761b726dd34fb83930e26aab4e9ac3899aa1fa78";
if (process.env.MODEL_CACHE) env.cacheDir = process.env.MODEL_CACHE;
let model: Promise<FeatureExtractionPipeline> | undefined;

/** Unit vectors; e5 wants to know whether a text is a question or a passage. */
export async function embed(kind: "query" | "passage", texts: string[]): Promise<Float32Array[]> {
  model ??= pipeline("feature-extraction", "Xenova/multilingual-e5-small", { dtype: "q8", revision: REVISION, session_options: { intraOpNumThreads: 4 } });
  const run = await model;
  const out: Float32Array[] = [];
  for (const t of texts) out.push(Float32Array.from((await run(`${kind}: ${t}`, { pooling: "mean", normalize: true })).data as Float32Array));
  return out;
}
export const dot = (a: Float32Array, b: Float32Array) => a.reduce((s, x, i) => s + x * b[i], 0);
