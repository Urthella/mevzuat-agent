# mevzuat-agent

Finds candidate articles in three Turkish laws for a question in plain language: Labour (4857),
Consumer Protection (6502) and Personal Data Protection (KVKK, 6698). It shows the article itself,
whole, with its footnotes, and never states an answer of its own.

**Not legal advice.** The questions it's measured on were written by an AI. No lawyer reviewed them.

```sh
npm ci
node src/main.ts Fazla mesai ücreti ne kadar?
```

Needs Node 24. The first run downloads two models, about 260 MB; after that it works offline, with
no API key.

## Why it doesn't answer

Given the right article, a local 4-billion-parameter model (Qwen3-4B, 4-bit, thinking off) was asked eight
questions. It told someone four years into a job that their leave is 26 days. The law says 14. The
quote it gave was real and from the right article, so checking quotes would not have caught it. Eight
questions are no accuracy figure, but one such mistake is enough for a tool about rights.

## How good the search is

The [golden set](golden/golden.json) was committed before any search code: 40 questions with an
article and a word-for-word quote, and 10 whose answer is in none of the three laws. Fifteen are
held out and have not been run yet. On the other 28 with an answer:

| Search | Right article first | In the first five |
|---|---|---|
| BM25, whole words | 10 | 12 |
| BM25, first five letters of each word | 10 | 14 |
| e5 embeddings | 13 | 23 |
| BM25 and e5, fused | 12 | 18 |
| **e5, reread by mmarco** (used) | **16** | **24** |
| e5, reread by bge-reranker-v2-m3 | 17 | 24 |

- **Fusion made it worse.** Questions are everyday Turkish, the laws aren't, so BM25 often has no
  shared word to go by and pulls e5's right answer down.
- **The marked line is right in 19 of those 24**, so it's where to start reading. The article is
  always shown whole.
- **No score tells when the laws hold no answer.** Over seven such questions, every score separated
  them only somewhat (AUC 0.62 to 0.77). So every result says what was searched and that the answer
  may be elsewhere.
- **28 questions are few.** One is 3.6 points; a difference of one means nothing.

## How it's checked

- The text is mevzuat.gov.tr's own, fetched 2026-11-29 and kept in `data/raw`: 268 articles, 250 in
  force. Tests check that each number is there once and that tables after the last article stay out.
- Each quote must be in its article, word for word, and in no other.
- `npm run gate` runs the real models on the tuning questions in CI, and a change that finds the
  right article in the first five less often than the baseline fails. A pull request is judged by
  main's questions and baseline, so it can't lower its own bar there; its code can still be read by
  a person before merging.

## Limits

- Three laws, as they stood on one day. No regulations, case law or other laws.
- The longest article line (4857/30) is cut when the reranker reads it.
- Amounts in the text may be out of date: they're revalued yearly, sometimes only in a footnote.
  The yearly table of 6502's fines isn't included.

## Models

[multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small) (MIT) and
[mmarco-mMiniLMv2-L12-H384-v1](https://huggingface.co/cross-encoder/mmarco-mMiniLMv2-L12-H384-v1)
(Apache-2.0), pinned by revision. Code: MIT.
