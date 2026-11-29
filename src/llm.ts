// llama.cpp's server on this computer; output is held to a schema.
import type { Ask } from "./agent.ts";

const HERE = ["127.0.0.1", "localhost", "[::1]"];
const SCHEMAS = {
  wordings: { type: "object", properties: { aramalar: { type: "array", items: { type: "string", maxLength: 120 }, maxItems: 2 } }, required: ["aramalar"] },
  line: { type: "object", properties: { satir: { type: "integer" } }, required: ["satir"] },
};

export function asker(at = process.env.LLAMA_URL ?? "http://127.0.0.1:8080"): Ask {
  const url = new URL(at);
  if (url.protocol !== "http:" || !HERE.includes(url.hostname) || url.username) throw new Error("LLAMA_URL bu bilgisayarda olmalı: istekler sakladığınız bilgileri taşır");
  return async (prompt, kind) => {
  const r = await fetch(`${url.origin}/v1/chat/completions`, {
    method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({ messages: [{ role: "user", content: prompt }], temperature: 0, seed: 1, max_tokens: 200, cache_prompt: false, chat_template_kwargs: { enable_thinking: false }, response_format: { type: "json_schema", json_schema: { name: kind, schema: SCHEMAS[kind] } } }),
  });
  if (!r.ok) throw new Error(`llama-server ${r.status}`);
  // Never with its cause: that would quote the model.
  const said = (await r.json()) as any;
  try {
    return JSON.parse(said.choices[0].message.content);
  } catch {
    throw new Error("modelin yanıtı istenen biçimde değil");
  }
  };
}
