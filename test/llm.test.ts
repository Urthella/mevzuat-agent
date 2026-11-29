import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { asker } from "../src/llm.ts";

async function says(content: string, run: (ask: ReturnType<typeof asker>) => Promise<void>) {
  const s = createServer((_q, r) => r.end(JSON.stringify({ choices: [{ message: { content } }] })));
  await new Promise<void>((ok) => s.listen(0, "127.0.0.1", ok));
  await run(asker(`http://127.0.0.1:${(s.address() as { port: number }).port}`)).finally(() => s.close());
}

test("a reply that isn't the JSON asked for fails without repeating what the model said", () =>
  says("Hakkınız 26 gün", (ask) => assert.rejects(ask("?", "line"), (e: Error) => !e.message.includes("26") && !e.message.includes("Hakk"))));

test("a JSON reply comes back as it is", () => says('{"satir":2}', async (ask) => assert.deepEqual(await ask("?", "line"), { satir: 2 })));

test("only a model on this computer is asked: prompts carry what the user kept", () => {
  for (const bad of ["http://example.com:8080", "https://10.0.0.5", "http://127.0.0.1.example.com", "http://localhost@evil.test", "file:///x"]) assert.throws(() => asker(bad), /bu bilgisayar/);
  for (const ok of ["http://127.0.0.1:8080", "http://localhost:1", "http://[::1]:8080"]) asker(ok);
});
