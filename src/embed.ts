// multilingual-e5-small (MIT, intfloat), 8-bit, on the CPU.
import { type FeatureExtractionPipeline, pipeline } from "@huggingface/transformers";
import "./hub.ts";
import { E5 } from "./pins.ts";

let model: Promise<FeatureExtractionPipeline> | undefined;

/** Unit vectors; e5 wants to know whether a text is a question or a passage. */
export async function embed(kind: "query" | "passage", texts: string[]): Promise<Float32Array[]> {
  const { id, ...options } = E5;
  model ??= pipeline("feature-extraction", id, { ...options, session_options: { intraOpNumThreads: 4 } });
  // A download that failed may work next time.
  model.catch(() => (model = undefined));
  const run = await model;
  const out: Float32Array[] = [];
  for (const t of texts) out.push(Float32Array.from((await run(`${kind}: ${t}`, { pooling: "mean", normalize: true })).data as Float32Array));
  return out;
}
