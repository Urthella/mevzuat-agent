import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { env } from "@huggingface/transformers";

if (process.env.MODEL_CACHE) env.cacheDir = process.env.MODEL_CACHE;
const network = env.fetch;
const pinned = new Map<string, string>();

/** The library looks for tokenizer files at "main" whatever revision is asked for: send it to ours, from disk when there. */
export function pin(id: string, revision: string): void {
  pinned.set(id, revision);
}
env.fetch = async (input: string | URL, init?: RequestInit) => {
  const url = String(input);
  for (const [id, revision] of pinned) {
    const [, file] = url.split(`/${id}/resolve/main/`);
    if (!file) continue;
    const saved = join(env.cacheDir!, id, revision, file);
    if (!existsSync(saved)) return network(url.replace("/resolve/main/", `/resolve/${revision}/`), init);
    const bytes = readFileSync(saved);
    return new Response(bytes, { headers: { "content-length": String(bytes.length) } });
  }
  return network(input, init);
};
