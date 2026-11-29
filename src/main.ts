#!/usr/bin/env node
import { models } from "./models.ts";
import { describe, search } from "./search.ts";

const question = process.argv.slice(2).join(" ").trim();
if (question) console.log(describe(await search(question, await models())));
else {
  console.error('usage: node src/main.ts "soru"');
  process.exitCode = 2;
}
