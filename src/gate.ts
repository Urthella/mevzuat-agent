/** A change may merge when the right article is in the first five at least as often as before. */
export const gate = (hits: number, baseline: number) => ({ open: hits >= baseline, text: `Recall@5 on the tuning questions: ${hits}, baseline ${baseline}` });
