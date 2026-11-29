// BM25 over short texts, with Turkish-aware words.

export const tokenize = (s: string): string[] => s.toLocaleLowerCase("tr").match(/[\p{L}\p{N}]+/gu) ?? [];
/** Words cut to five letters: a rough Turkish stemmer, since suffixes come after the root. */
export const stem5 = (s: string) => tokenize(s).map((w) => w.slice(0, 5));

const K1 = 1.2;
const B = 0.75;

export class Bm25 {
  readonly words: (s: string) => string[];
  readonly docs: Map<string, number>[];
  readonly lengths: number[];
  readonly df = new Map<string, number>();

  constructor(texts: string[], words: (s: string) => string[]) {
    this.words = words;
    const tokens = texts.map(words);
    this.lengths = tokens.map((t) => t.length);
    this.docs = tokens.map((t) => {
      const tf = new Map<string, number>();
      for (const w of t) tf.set(w, (tf.get(w) ?? 0) + 1);
      for (const w of tf.keys()) this.df.set(w, (this.df.get(w) ?? 0) + 1);
      return tf;
    });
  }

  scores(query: string): number[] {
    const n = this.docs.length;
    const average = this.lengths.reduce((a, b) => a + b, 0) / n;
    const terms = [...new Set(this.words(query))];
    return this.docs.map((tf, i) => {
      let s = 0;
      for (const w of terms) {
        const f = tf.get(w) ?? 0;
        const df = this.df.get(w) ?? 0;
        s += (Math.log(1 + (n - df + 0.5) / (df + 0.5)) * f * (K1 + 1)) / (f + K1 * (1 - B + (B * this.lengths[i]) / average));
      }
      return s;
    });
  }
}
