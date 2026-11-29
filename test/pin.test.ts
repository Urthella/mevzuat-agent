import assert from "node:assert/strict";
import { test } from "node:test";
import { pinnedUrl, E5 } from "../src/pins.ts";

test("every file of a pinned model is asked for at its revision, others are left alone", () => {
  const at = (p: string) => `https://huggingface.co/${p}`;
  assert.equal(pinnedUrl(at(`${E5.id}/resolve/main/tokenizer.json`)), at(`${E5.id}/resolve/${E5.revision}/tokenizer.json`));
  assert.match(pinnedUrl(at("cross-encoder/mmarco-mMiniLMv2-L12-H384-v1/resolve/main/config.json")), /resolve\/1427fd65/);
  assert.equal(pinnedUrl(at("other/model/resolve/main/x")), at("other/model/resolve/main/x"));
});
