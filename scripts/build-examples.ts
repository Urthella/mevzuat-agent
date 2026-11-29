// Searches the page's example questions ahead of time, so they need no download. None is in the golden set.
import { writeFileSync } from "node:fs";
import { models } from "../src/models.ts";
import { search } from "../src/search.ts";

/** "not": a known fault the reader should hear of. */
const QUESTIONS = [
  { soru: "Fazla mesai ücreti ne kadar?", not: "Bilinen hata: ilk maddedeki işaret yanlış fıkrada, özel bir durumu gösteriyor. Maddenin tamamını okuyun." },
  { soru: "Aldığım ürün bozuk çıktı, ne yapabilirim?", not: "" },
  { soru: "Hakkımda hangi bilgilerin tutulduğunu öğrenebilir miyim?", not: "" },
  { soru: "Hafta tatilinde çalışırsam ne olur?", not: "" },
  { soru: "Ev sahibim kirayı ne kadar artırabilir?", not: "Bilinen durum: kira artışı bu üç kanunda düzenlenmez. Arama bunu anlayamaz, yine de en yakın beş maddeyi getirir." },
];
const m = await models();
const examples = [];
for (const { soru, not } of QUESTIONS) examples.push({ soru, not, found: (await search(soru, m)).map((f) => ({ id: f.article.id, line: f.line })) });
writeFileSync(new URL("../data/examples.json", import.meta.url), `${JSON.stringify(examples, null, 1)}\n`);
for (const e of examples) console.log(e.soru, e.found.map((f) => f.id).join(" "));
