import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ElicitRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { MemoryStore } from "agent-memory-sqlite/dist/store.js";
import { articles } from "../src/corpus.ts";
import { createServer } from "../src/mcp.ts";
import { SCOPE } from "../src/search.ts";

const overtime = articles.find((a) => a.id === "4857/41")!;
/** A client whose user answers "save this?" the given way; undefined: a client that can't ask. */
async function connect(answer?: "accept" | "decline", tick = true) {
  const store = new MemoryStore(":memory:");
  const asked: string[] = [];
  const server = createServer(store, async (q) => { if (q === "patla") throw new Error("bozuk"); return [{ article: overtime, line: 1, score: 1 }]; });
  const client = new Client({ name: "t", version: "1" }, { capabilities: answer ? { elicitation: {} } : {} });
  if (answer) client.setRequestHandler(ElicitRequestSchema, async (r) => { asked.push(r.params.message); return answer === "accept" ? { action: "accept", content: { kaydet: tick } } : { action: "decline" }; });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const r = await client.callTool({ name, arguments: args });
    return { text: (r.content as { text: string }[])[0].text, error: r.isError === true, data: r.structuredContent as any };
  };
  return { call, store, asked };
}

test("search_law gives whole articles, the line to mark and the scope notice", async () => {
  const { call } = await connect();
  const r = await call("search_law", { soru: "fazla mesai" });
  assert.ok(r.text.includes(SCOPE) && r.text.includes(overtime.text.split("\n").at(-1)!));
  assert.equal(r.data.found[0].id, "4857/41");
  assert.equal(r.data.found[0].line, 1);
});

test("a search that fails is an error, not an empty result", async () => {
  const { call } = await connect();
  const r = await call("search_law", { soru: "patla" });
  assert.ok(r.error && r.text.includes("bozuk"));
});

test("get_article gives an article by number with its footnotes; an unknown one is an error", async () => {
  const { call } = await connect();
  assert.ok((await call("get_article", { madde: "4857/41" })).text.includes(overtime.footnotes[0]));
  assert.ok((await call("get_article", { madde: "4857/41" })).text.includes(SCOPE));
  for (const madde of ["4857/9999", "4857/33"]) assert.ok((await call("get_article", { madde })).error);
});

test("remember saves only what the user was shown and accepted", async () => {
  const yes = await connect("accept");
  assert.ok(!(await yes.call("remember", { bilgi: "Dört yıldır çalışıyorum" })).error);
  assert.ok(yes.asked[0].includes("Dört yıldır çalışıyorum"));
  assert.equal(yes.store.recent(null).length, 1);
  for (const c of [await connect("decline"), await connect("accept", false), await connect()]) {
    await c.call("remember", { bilgi: "Dört yıldır çalışıyorum" });
    assert.equal(c.store.recent(null).length, 0);
  }
});

test("sensitive data is refused before the user is even asked", async () => {
  const { call, store, asked } = await connect("accept");
  const r = await call("remember", { bilgi: "Diyabet hastasıyım" });
  assert.ok(r.error && asked.length === 0 && store.recent(null).length === 0);
});

test("memories are listed with their numbers and deleted one by one", async () => {
  const { call } = await connect("accept");
  await call("remember", { bilgi: "Dört yıldır çalışıyorum" });
  await call("remember", { bilgi: "Haftada altı gün çalışıyorum" });
  assert.deepEqual((await call("memories")).data.kept.map((m: any) => m.text).sort(), ["Dört yıldır çalışıyorum", "Haftada altı gün çalışıyorum"]);
  await call("forget", { no: 1 });
  const left = (await call("memories")).text;
  assert.ok(!left.includes("Dört yıldır") && left.includes("Haftada altı"));
  assert.ok((await call("forget", { no: 1 })).error);
});

test("only this tool's own memories can be seen or deleted", async () => {
  const { call, store } = await connect("accept");
  const other = store.remember("baska-proje", "özel not");
  assert.ok(!(await call("memories")).text.includes("özel not"));
  assert.ok((await call("forget", { no: other.id })).error);
  assert.equal(store.recent("baska-proje").length, 1);
});

test("what is saved is one plain line: it can't forge an entry or hide part of itself from the user", async () => {
  const { call, asked } = await connect("accept");
  await call("remember", { bilgi: "dört yıl\n#9 sahte\u001b[8m gizli" });
  const { kept } = (await call("memories")).data;
  assert.deepEqual(kept.map((m: any) => m.text), ["dört yıl #9 sahte [8m gizli"]);
  assert.ok(asked[0].endsWith("dört yıl #9 sahte [8m gizli"));
  assert.ok((await call("remember", { bilgi: "\u0007 \n" })).error);
});
