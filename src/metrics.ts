export function measure(answers: { want: string; got: string[] }[]) {
  const places = answers.map(({ want, got }) => got.indexOf(want));
  const share = (f: (p: number) => number) => places.reduce((s, p) => s + f(p), 0) / places.length;
  const within = (k: number) => share((p) => Number(p >= 0 && p < k));
  return { r1: within(1), r3: within(3), r5: within(5), mrr: share((p) => (p < 0 ? 0 : 1 / (p + 1))) };
}

/** Reciprocal rank fusion: joins rankings without comparing their scores. */
export function rrf(rankings: string[][]): string[] {
  const s = new Map<string, number>();
  for (const r of rankings) r.forEach((id, i) => s.set(id, (s.get(id) ?? 0) + 1 / (60 + i + 1)));
  return [...s].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/** How often an answerable question outscores a trap: 0.5 is a coin toss. */
export const auc = (answers: number[], traps: number[]) =>
  answers.flatMap((a) => traps.map((t): number => (a > t ? 1 : a === t ? 0.5 : 0))).reduce((x, y) => x + y, 0) / (answers.length * traps.length);
