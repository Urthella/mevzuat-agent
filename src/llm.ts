// llama.cpp's server on this computer; output is held to a schema.
import type { Ask } from "./agent.ts";

const URL_ = process.env.LLAMA_URL ?? "http://127.0.0.1:8080";
const SCHEMAS = {
  wordings: { type: "object", properties: { aramalar: { type: "array", items: { type: "string", maxLength: 120 }, maxItems: 2 } }, required: ["aramalar"] },
  line: { type: "object", properties: { satir: { type: "integer" } }, required: ["satir"] },
};

export const ask: Ask = async (prompt, kind) => {
  const r = await fetch(`${URL_}/v1/chat/completions`, {
    method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({ messages: [{ role: "user", content: prompt }], temperature: 0, seed: 1, max_tokens: 100, cache_prompt: false, chat_template_kwargs: { enable_thinking: false }, response_format: { type: "json_schema", json_schema: { name: kind, schema: SCHEMAS[kind] } } }),
  });
  if (!r.ok) throw new Error(`llama-server ${r.status}`);
  return JSON.parse(((await r.json()) as any).choices[0].message.content);
};
