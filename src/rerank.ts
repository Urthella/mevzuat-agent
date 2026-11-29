// A cross-encoder reads the question and a passage together: slower than e5, but it sees both.
import { AutoModelForSequenceClassification, AutoTokenizer } from "@huggingface/transformers";
import { pin } from "./hub.ts";

const MODELS = {
  mmarco: { id: "cross-encoder/mmarco-mMiniLMv2-L12-H384-v1", options: { revision: "1427fd652930e4ba29e8149678df786c240d8825", dtype: "fp32", model_file_name: "model_quint8_avx2" } },
  bge: { id: "onnx-community/bge-reranker-v2-m3-ONNX", options: { revision: "6f5ff65298512715a1e669753bc754d2bc8f367b", dtype: "q8" } },
} as const;
export type Reranker = keyof typeof MODELS;

export async function reranker(name: Reranker) {
  const { id, options } = MODELS[name];
  pin(id, options.revision);
  const tokenizer = await AutoTokenizer.from_pretrained(id, { revision: options.revision });
  const model = await AutoModelForSequenceClassification.from_pretrained(id, { ...options, session_options: { intraOpNumThreads: 4 } });
  return async (query: string, texts: string[]): Promise<number[]> => {
    const scores: number[] = [];
    for (const t of texts) {
      const { logits } = await model(tokenizer(query, { text_pair: t, truncation: true, max_length: 384 }));
      scores.push(Number(logits.data[0]));
    }
    return scores;
  };
}
