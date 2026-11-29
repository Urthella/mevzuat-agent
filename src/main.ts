#!/usr/bin/env node
import { models } from "./models.ts";
import { describe, search } from "./search.ts";

const question = process.argv.slice(2).join(" ").trim();
if (question) {
  try {
    console.log(describe(await search(question, await models())));
  } catch (error) {
    console.error(`mevzuat-agent: ${(error as Error).message}`);
    process.exitCode = 2;
  }
} else {
  console.error('usage: node src/main.ts "soru"');
  process.exitCode = 2;
}
