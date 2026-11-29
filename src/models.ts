import { embed } from "./embed.ts";
import { reranker } from "./rerank.ts";
import type { Models } from "./search.ts";
import { vectors } from "./vectors.ts";

export async function models(): Promise<Models> {
  return { vectors: vectors(), embed: async (q) => (await embed("query", [q]))[0], rerank: await reranker("mmarco") };
}
