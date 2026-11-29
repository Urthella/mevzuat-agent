// hub.ts for the browser, where the library keeps files itself.
import { env } from "@huggingface/transformers";
import { CACHE } from "./cache.ts";

env.allowLocalModels = false;
env.cacheKey = CACHE;
// Our own copy: the default is a CDN, which would be one more place the page talks to.
env.backends.onnx.wasm!.wasmPaths = { mjs: new URL("ort.mjs", self.location.href).href, wasm: new URL("ort.wasm", self.location.href).href };
const network = env.fetch;
const pinned = new Map<string, string>();
export function pin(id: string, revision: string): void {
  pinned.set(id, revision);
}
env.fetch = (input: string | URL, init?: RequestInit) => {
  let url = String(input);
  for (const [id, revision] of pinned) url = url.replace(`/${id}/resolve/main/`, `/${id}/resolve/${revision}/`);
  return network(url, init);
};
