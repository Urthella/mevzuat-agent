# mevzuat-agent

Finds candidate articles in three Turkish laws for a question in plain language: Labour (4857),
Consumer Protection (6502) and Personal Data Protection (KVKK, 6698). It shows the article itself,
whole, with its footnotes, and never states an answer of its own.

**Not legal advice.** The questions it's measured on were written by an AI. No lawyer reviewed them.

Three ways in, all without a server or an API key:

- **The page** (`npm run site`, published from CI): the whole search runs in the browser. Examples
  need no download; your own question needs about 285 MB once, after asking. About 8 seconds a
  question on a laptop.
- **The command line:** `npm ci`, then `node src/main.ts Fazla mesai ücreti ne kadar?` Needs Node 24.
  The first run downloads 260 MB of models, then it works offline.
- **An MCP server**, for any agent: `claude mcp add mevzuat -- node /path/to/src/mcp.ts`

That example question finds the right article and marks the wrong line of it: a special case instead
of the rule. It's kept because that's what the tool does.

```mermaid
flowchart LR
  Q[question] --> E[e5: 40 nearest lines] --> R[mmarco reads them again] --> A[5 whole articles, one line marked each]
  M[local model, optional] -. search words, line numbers .-> A
```

## Why it doesn't answer

Given the right article, a local 4-billion-parameter model (Qwen3-4B, 4-bit, thinking off) was asked eight
questions. It told someone four years into a job that their leave is 26 days. The law says 14. The
quote it gave was real and from the right article, so checking quotes would not have caught it. Eight
questions are no accuracy figure, but one such mistake is enough for a tool about rights.

## How good the search is

The [golden set](golden/golden.json) was committed before any search code: 40 questions with an
article and a word-for-word quote, and 10 whose answer is in none of the three laws. Fifteen were
held out (12 with an answer, 3 without) and run once, at the end, after everything was fixed. The
other 28 with an answer are the tuning questions the method was chosen on.

| Search | Tuning: first | Tuning: first five of 28 | Held out: first five of 12 |
|---|---|---|---|
| BM25, whole words | 10 | 12 | 9 |
| BM25, first five letters of each word | 10 | 14 | 10 |
| e5 embeddings | 13 | 23 | 9 |
| BM25 and e5, fused | 12 | 18 | 11 |
| **e5, reread by mmarco** (used) | **16** | **24** | **10** |
| e5, reread by bge-reranker-v2-m3 | 17 | 24 | 10 |

The browser gets the same 24 and 16, missing the same four.

- **Held out, fusion came first by one question.** Switching to it now would turn the held-out
  questions into tuning questions, so it stays as a finding.
- **On the tuning questions fusion made it worse.** Questions are everyday Turkish, the laws aren't, so BM25 often has no
  shared word to go by and pulls e5's right answer down.
- **The marked line is right in 19 of those 24** (held out: 8 of 10), so it's where to start reading. The article is
  always shown whole.
- **No score tells when the laws hold no answer.** Over seven such questions, every score separated
  them only somewhat (AUC 0.62 to 0.77; over the three held out, 0.72 to 0.92). So every result says what was searched and that the answer
  may be elsewhere.
- **28 questions are few.** One is 3.6 points; a difference of one means nothing, and 12 are fewer still.

## The agent, and what it's worth

`node src/ask.ts "soru"` is a client of the MCP server with a local model (Qwen3-4B in llama.cpp, at
`LLAMA_URL`, this computer only). The model can do two things: suggest other search words, and say
which line to mark. Both are checked as a list of words and a number; nothing it writes is shown, and
it can't push out the question's own first three articles. With no model running, the search's result
is shown as it is.

**It doesn't help.** On the tuning questions it moved 45 marks, fixing 2 and breaking 2: 24 and 19
before, 24 and 19 after, at 9 seconds instead of 1.3. Held out it gained one mark of ten.

## Memory

`remember`, `memories` and `forget` keep single facts ("four years at the same job") with
[agent-memory-sqlite](https://github.com/Urthella/agent-memory-sqlite), in `~/.mevzuat-agent/memory.db`
(`MEVZUAT_MEMORY`). Every save shows the user the exact text and asks; a client that can't ask can't
save. Identity numbers and the special kinds of data in KVKK article 6 are refused by a word list,
which catches plain wordings only. Deleted text may stay in the file's free pages until SQLite reuses
them.

## How it's checked

- The text is mevzuat.gov.tr's own, fetched 2026-11-29 and kept in `data/raw`: 268 articles, 250 in
  force. Tests check that each number is there once and that tables after the last article stay out.
- Each quote must be in its article, word for word, and in no other.
- `npm run gate` runs the real models on the tuning questions in CI, and a change that finds the
  right article in the first five less often than the baseline fails. A pull request is judged by
  main's questions and baseline, so it can't lower its own bar there; its code can still be read by
  a person before merging.

## Limits

- The page's security policy doesn't bind the worker that downloads the models: GitHub Pages can't send
  it as a header.
- Tried in Chromium only. Not tried in Safari, in Firefox or on a real phone.
- Three laws, as they stood on one day. No regulations, case law or other laws.
- The longest article line (4857/30) is cut when the reranker reads it.
- Amounts in the text may be out of date: they're revalued yearly, sometimes only in a footnote.
  The yearly table of 6502's fines isn't included.

## Models

[multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small) (MIT) and
[mmarco-mMiniLMv2-L12-H384-v1](https://huggingface.co/cross-encoder/mmarco-mMiniLMv2-L12-H384-v1)
(Apache-2.0), pinned by revision. Code: MIT. Fonts: Alfa Slab One and
Source Sans 3 (OFL). The page carries [transformers.js](https://github.com/huggingface/transformers.js)
(Apache-2.0) and [onnxruntime-web](https://github.com/microsoft/onnxruntime) (MIT).
