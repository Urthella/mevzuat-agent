# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
TypeScript without a framework, static files on GitHub Pages. No React, no Vite, no server.

## Users
Someone in Turkey looking up their own rights: not a lawyer, often on a phone, reading everyday Turkish rather than legal Turkish. Engineers and recruiters come second and have the evaluation page.

## Product Purpose
Takes a question in plain Turkish and finds candidate articles in three laws (4857, 6502, 6698), so the person reads the law itself. Success is reaching the right article and reading it whole.

## Positioning
It never states an answer. It only marks the line to start reading from, and publishes how often it is wrong.

## Operating Context
A question on the left, the whole article on the right, its line marked. Up to five candidates. Results of example questions ship with the page. Searching one's own question needs about 300 MB of models once; the page says so and asks before downloading. After that it runs in the browser, and the question never leaves the device.

## Capabilities and Constraints
- 268 articles, 250 in force, from mevzuat.gov.tr as fetched on 2026-11-29. Footnotes are part of an article.
- Articles run from one line to a very long page. Every article is shown whole, never clipped behind "read more".
- No score tells whether the laws hold an answer, so there is no "not found" state. The scope notice is on every result.
- Questions are at most 300 characters.
- No memory, accounts or analytics in the demo. No paid API.
- Two surfaces: the reading desk and the evaluation page (later).

## Evidence on Hand
README.md and golden/report-tune.json: right article in the first five 24 of 28, marked line right in 19 of those 24. No testimonials, users or lawyer review exist; none may be invented.

## Product Principles
- The law speaks; the page doesn't.
- A mark says "start here", never "this is your answer".
- Limits are said where they matter, in plain Turkish.
- Nothing is downloaded or kept without being asked first.

## Accessibility & Inclusion
Turkish interface, light and dark, phone and desktop, keyboard and screen reader, WCAG AA contrast. The mark never relies on colour alone.
