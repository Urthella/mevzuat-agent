#!/usr/bin/env node
// The laws as an MCP server. It shows articles; it never says what they mean.
import { homedir } from "node:os";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { MemoryStore } from "agent-memory-sqlite/dist/store.js";
import { z } from "zod";
import { articles } from "./corpus.ts";
import { models } from "./models.ts";
import { sensitive } from "./private.ts";
import { describe, type Found, SCOPE, search, shown } from "./search.ts";

const PROJECT = "mevzuat-agent";
const ALL = 1000;
/** How long the user may take to answer. */
const PATIENCE = 600_000;
const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const fail = (t: string) => ({ ...text(t), isError: true });

export function createServer(store: MemoryStore, find: (question: string) => Promise<Found[]>): McpServer {
  const server = new McpServer({ name: "mevzuat-agent", version: "0.1.0" });
  const mine = () => store.recent(PROJECT, ALL);

  server.registerTool("search_law", {
    description: "Finds candidate articles in three Turkish laws (4857, 6502, 6698) for a question in Turkish. Show the user the articles whole and don't state a conclusion: the marked line is often not the answer.",
    inputSchema: { soru: z.string().describe("The question, in Turkish, at most 300 characters") },
    outputSchema: { found: z.array(z.object({ id: z.string(), heading: z.string(), lines: z.array(z.string()), line: z.number().int(), footnotes: z.array(z.string()) })), scope: z.string() },
    annotations: { readOnlyHint: true },
  }, async ({ soru }) => {
    try {
      const found = await find(soru);
      return { ...text(describe(found)), structuredContent: { found: found.map(shown), scope: SCOPE } };
    } catch (error) {
      return fail(`Arama tamamlanamadı: ${(error as Error).message}`);
    }
  });

  server.registerTool("get_article", {
    description: 'One article in force, whole, with its footnotes. Named like "4857/41", "6698/geçici-1" or "6502/47/A".',
    inputSchema: { madde: z.string() },
    annotations: { readOnlyHint: true },
  }, ({ madde }) => {
    const a = articles.find((x) => x.id === madde.trim());
    if (!a) return fail(`${madde}: yürürlükte böyle bir madde yok`);
    return text([`${a.id} ${a.heading}`, a.text, ...a.footnotes.map((f) => `dipnot: ${f}`), "", SCOPE].join("\n"));
  });

  server.registerTool("remember", {
    description: "Keeps one fact about the user's situation, on this computer only, after asking the user. Never for health, identity numbers or other sensitive data.",
    inputSchema: { bilgi: z.string().trim().min(1).max(300) },
  }, async ({ bilgi: said }) => {
    // One plain line: what the user is shown is all that is saved.
    const bilgi = said.replace(/[\p{C}\s]+/gu, " ").trim();
    if (!bilgi) return fail("Kaydedilmedi: bilgi boş.");
    const kind = sensitive(bilgi);
    if (kind) return fail(`Kaydedilmedi: özel nitelikli veri (${kind}) saklanmaz.`);
    if (!server.server.getClientCapabilities()?.elicitation) return fail("Kaydedilmedi: bu istemci kullanıcıya soramıyor, sormadan kayıt yapılmaz.");
    const reply = await server.server.elicitInput({
      message: `Bu bilgi bu bilgisayarda saklansın mı? Sonra görebilir ve silebilirsiniz.\n\n${bilgi}`,
      requestedSchema: { type: "object", properties: { kaydet: { type: "boolean", title: "Sakla", default: false } }, required: ["kaydet"] },
    }, { timeout: PATIENCE });
    if (reply.action !== "accept" || reply.content?.kaydet !== true) return text("Kaydedilmedi: kullanıcı istemedi.");
    return text(`#${store.remember(PROJECT, bilgi).id} olarak saklandı.`);
  });

  server.registerTool("memories", {
    description: "Everything kept about the user, with numbers.",
    outputSchema: { kept: z.array(z.object({ no: z.number().int(), text: z.string() })) },
    annotations: { readOnlyHint: true },
  }, () => ({ ...text(mine().map((m) => `#${m.id} ${m.content}`).join("\n") || "Saklanan bilgi yok."), structuredContent: { kept: mine().map((m) => ({ no: m.id, text: m.content })) } }));

  server.registerTool("forget", {
    description: "Deletes one kept fact by its number.",
    inputSchema: { no: z.number().int() },
    annotations: { destructiveHint: true },
  }, ({ no }) => (mine().some((m) => m.id === no) && store.forget(no) ? text(`#${no} silindi.`) : fail(`#${no} yok.`)));

  return server;
}

const MEMORY = process.env.MEVZUAT_MEMORY ?? join(homedir(), ".mevzuat-agent", "memory.db");

if (import.meta.main) {
  // For the user's eyes only, where the system knows such modes.
  process.umask(0o077);
  let ready: ReturnType<typeof models> | undefined;
  const find = async (q: string) => {
    ready ??= models();
    ready.catch(() => (ready = undefined));
    return search(q, await ready);
  };
  await createServer(new MemoryStore(MEMORY), find).connect(new StdioServerTransport());
}
