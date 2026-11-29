#!/usr/bin/env node
// The agent on the command line: a client of the MCP server, so it can do only what the server's tools can.
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { ElicitRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { answer, type Law } from "./agent.ts";
import { asker } from "./llm.ts";
import { layout, SCOPE } from "./search.ts";

const USAGE = `usage: node src/ask.ts "soru"
       node src/ask.ts --hatirla "bilgi"   keep a fact, after asking
       node src/ask.ts --bellek            show what's kept
       node src/ask.ts --unut NO           delete one`;
const WAIT = { timeout: 600_000 };

const client = new Client({ name: "mevzuat-agent", version: "0.1.0" }, { capabilities: { elicitation: {} } });
client.setRequestHandler(ElicitRequestSchema, async ({ params }) => {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  const said = await rl.question(`${params.message}\n\n[e/H] `).finally(() => rl.close());
  return /^e(vet)?$/i.test(said.trim()) ? { action: "accept", content: { kaydet: true } } : { action: "decline" };
});
async function call(name: string, args: Record<string, unknown> = {}) {
  const r = await client.callTool({ name, arguments: args }, undefined, WAIT);
  const text = (r.content as { text: string }[])[0].text;
  if (r.isError) throw new Error(text);
  return { text, data: r.structuredContent as any };
}

async function main(args: string[]): Promise<string> {
  const [first, ...rest] = args;
  if (first === "--bellek") return (await call("memories")).text;
  if (first === "--unut") return (await call("forget", { no: Number(rest[0]) })).text;
  if (first === "--hatirla") return (await call("remember", { bilgi: rest.join(" ") })).text;
  const ask = asker();
  const kept = ((await call("memories")).data.kept as { text: string }[]).map((m) => m.text);
  const laws = await answer(args.join(" ").trim(), kept, async (soru) => (await call("search_law", { soru })).data.found as Law[], async (prompt, kind) => {
    try {
      return await ask(prompt, kind);
    } catch (error) {
      if (!told) console.error(`mevzuat-agent: yerel model kullanılamadı (${(error as Error).message}), yalnızca arama sonucu gösteriliyor`);
      told = true;
      throw error;
    }
  });
  return `${layout(laws)}\n\n${SCOPE}`;
}

let told = false;
const args = process.argv.slice(2);
if (!args.length || (args[0].startsWith("--") && !["--bellek", "--unut", "--hatirla"].includes(args[0]))) {
  console.error(USAGE);
  process.exitCode = 2;
} else {
  try {
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [fileURLToPath(new URL("./mcp.ts", import.meta.url))], env: process.env as Record<string, string>, stderr: "inherit" }));
    console.log(await main(args));
  } catch (error) {
    console.error(`mevzuat-agent: ${(error as Error).message}`);
    process.exitCode = 2;
  } finally {
    await client.close();
  }
}
