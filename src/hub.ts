import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { env } from "@huggingface/transformers";
import { PINS, pinnedUrl } from "./pins.ts";

if (process.env.MODEL_CACHE) env.cacheDir = process.env.MODEL_CACHE;
const network = env.fetch;
/** Pinned files come from disk when there. */
env.fetch = async (input: string | URL, init?: RequestInit) => {
  const url = String(input);
  for (const [id, revision] of PINS) {
    const [, file] = url.split(`/${id}/resolve/main/`);
    if (!file) continue;
    const saved = join(env.cacheDir!, id, revision, file);
    if (!existsSync(saved)) return network(pinnedUrl(url), init);
    const bytes = readFileSync(saved);
    return new Response(bytes, { headers: { "content-length": String(bytes.length) } });
  }
  return network(input, init);
};
