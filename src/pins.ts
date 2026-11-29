/** Pinned: another model or revision makes other vectors. */
export const E5 = { id: "Xenova/multilingual-e5-small", dtype: "q8", revision: "761b726dd34fb83930e26aab4e9ac3899aa1fa78" } as const;
export const RERANKERS = {
  mmarco: { id: "cross-encoder/mmarco-mMiniLMv2-L12-H384-v1", options: { revision: "1427fd652930e4ba29e8149678df786c240d8825", dtype: "fp32", model_file_name: "model_quint8_avx2" } },
  bge: { id: "onnx-community/bge-reranker-v2-m3-ONNX", options: { revision: "6f5ff65298512715a1e669753bc754d2bc8f367b", dtype: "q8" } },
} as const;
export const PINS: [id: string, revision: string][] = [[E5.id, E5.revision], ...Object.values(RERANKERS).map((r): [string, string] => [r.id, r.options.revision])];

/** The library looks for tokenizer files at "main" whatever revision is asked for: send it to ours. */
export const pinnedUrl = (url: string) => PINS.reduce((u, [id, revision]) => u.replace(`/${id}/resolve/main/`, `/${id}/resolve/${revision}/`), url);
