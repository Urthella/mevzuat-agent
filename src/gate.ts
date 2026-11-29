/** A change may merge when the right article is in the first five at least as often, over as many questions. */
export const gate = (hits: number, baseline: { recallAt5: number; of: number }, of: number) => ({
  open: hits >= baseline.recallAt5 && of === baseline.of,
  text: `Recall@5 on the tuning questions: ${hits} of ${of}, baseline ${baseline.recallAt5} of ${baseline.of}`,
});
