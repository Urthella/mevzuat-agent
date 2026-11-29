// hub.ts for the browser, where the library keeps files itself.
import { env } from "@huggingface/transformers";
import { pinnedUrl } from "../src/pins.ts";
import { CACHE } from "./cache.ts";

declare const ORT: string;
env.allowLocalModels = false;
env.cacheKey = CACHE;
// Our own copy of the plain build, which every browser runs: the default is another one, from a CDN.
env.backends.onnx.wasm!.wasmPaths = { mjs: new URL(`ort-${ORT}.mjs`, self.location.href).href, wasm: new URL(`ort-${ORT}.wasm`, self.location.href).href };
const network = env.fetch;
env.fetch = (input: string | URL, init?: RequestInit) => network(pinnedUrl(String(input)), init);
