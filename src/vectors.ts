// The passages' e5 vectors, saved as 8-bit numbers behind a hash of the model and passages.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { passages } from "./corpus.ts";
import { decode, HASH, SIZE } from "./e5.ts";
import { E5 } from "./pins.ts";

export const FILE = new URL("../data/vectors.bin", import.meta.url);
const hash = (texts: string[]) => createHash("sha256").update(JSON.stringify([E5, texts])).digest();

export function pack(vectors: Float32Array[], texts: string[]): Buffer {
  const rows = vectors.map((v) => {
    const top = Math.max(...v.map(Math.abs));
    return Buffer.from(Int8Array.from(v, (x) => Math.round((x / top) * 127)).buffer);
  });
  return Buffer.concat([hash(texts), ...rows]);
}

export function unpack(file: Buffer, texts: string[]): Float32Array[] {
  if (!file.subarray(0, HASH).equals(hash(texts)) || file.length !== HASH + SIZE * texts.length) throw new Error("the saved vectors are of other passages: npm run vectors");
  return decode(file);
}

export const vectors = () => unpack(readFileSync(FILE), passages.map((p) => p.text));
