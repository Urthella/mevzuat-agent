// The search, off the page's own thread so it stays usable.
import { env } from "@huggingface/transformers";
import { embed } from "../src/embed.ts";
import { decode } from "../src/e5.ts";
import { reranker } from "../src/rerank.ts";
import { type Models, search } from "../src/search.ts";

export type Reply =
  | { kind: "progress"; step: "load" | "read"; id?: number; done: number; of: number }
  | { kind: "found"; id: number; found: { id: string; line: number }[] }
  | { kind: "failed"; id: number };

/** Measured: both models with their tokenizers, and the runtime. */
const TOTAL = 285e6;
declare const VECTORS: string;

let current = 0;
let ready: Promise<Models> | undefined;
const say = (r: Reply) => postMessage(r);

async function load(): Promise<Models> {
  let loaded = 0;
  const through = env.fetch;
  env.fetch = async (input: string | URL, init?: RequestInit) => {
    const r = await through(input, init);
    if (!r.body || !r.ok) return r;
    const count = new TransformStream<Uint8Array, Uint8Array>({ transform: (c, out) => { loaded += c.length; say({ kind: "progress", step: "load", done: loaded, of: Math.max(TOTAL, loaded) }); out.enqueue(c); } });
    return new Response(r.body.pipeThrough(count), { status: r.status, headers: r.headers });
  };
  const saved = await fetch(`vectors-${VECTORS}.bin`);
  if (!saved.ok) throw new Error("arama verisi indirilemedi");
  const vectors = decode(new Uint8Array(await saved.arrayBuffer()));
  await embed("query", ["ısınma"]);
  const score = await reranker("mmarco");
  const rerank = async (question: string, texts: string[]) => {
    const scores: number[] = [];
    const id = current;
    for (const text of texts) {
      scores.push(...(await score(question, [text])));
      say({ kind: "progress", id, step: "read", done: scores.length, of: texts.length });
    }
    return scores;
  };
  return { vectors, embed: async (q) => (await embed("query", [q]))[0], rerank };
}

onmessage = async ({ data }: MessageEvent<{ id: number; question: string }>) => {
  try {
    ready ??= load();
    current = data.id;
    const found = await search(data.question, await ready);
    say({ kind: "found", id: data.id, found: found.map((f) => ({ id: f.article.id, line: f.line })) });
  } catch (error) {
    console.error(error);
    say({ kind: "failed", id: data.id });
  }
};
