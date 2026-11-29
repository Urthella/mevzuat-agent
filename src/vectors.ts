// The passages' e5 vectors, saved as 8-bit numbers behind a hash of the model and passages.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { passages } from "./corpus.ts";

/** Pinned: another model or revision makes other vectors. */
export const E5 = { id: "Xenova/multilingual-e5-small", dtype: "q8", revision: "761b726dd34fb83930e26aab4e9ac3899aa1fa78" } as const;
const SIZE = 384;
export const FILE = new URL("../data/vectors.bin", import.meta.url);
const hash = (texts: string[]) => createHash("sha256").update(JSON.stringify([E5, texts])).digest();

export const dot = (a: Float32Array, b: Float32Array) => a.reduce((s, x, i) => s + x * b[i], 0);

export function pack(vectors: Float32Array[], texts: string[]): Buffer {
  const rows = vectors.map((v) => {
    const top = Math.max(...v.map(Math.abs));
    return Buffer.from(Int8Array.from(v, (x) => Math.round((x / top) * 127)).buffer);
  });
  return Buffer.concat([hash(texts), ...rows]);
}

export function unpack(file: Buffer, texts: string[]): Float32Array[] {
  if (!file.subarray(0, 32).equals(hash(texts)) || file.length !== 32 + SIZE * texts.length) throw new Error("the saved vectors are of other passages: npm run vectors");
  return texts.map((_, i) => {
    const v = Float32Array.from(Int8Array.from(file.subarray(32 + i * SIZE, 32 + (i + 1) * SIZE)));
    const length = Math.hypot(...v);
    return v.map((x) => x / length);
  });
}

export const vectors = () => unpack(readFileSync(FILE), passages.map((p) => p.text));
