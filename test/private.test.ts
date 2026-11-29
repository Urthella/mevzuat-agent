import assert from "node:assert/strict";
import { test } from "node:test";
import { sensitive } from "../src/private.ts";

test("an identity number is refused, however it is spaced; another long number isn't one", () => {
  for (const s of ["kimliğim 10000000146", "TC: 100 000 001 46", "10000000146."]) assert.match(sensitive(s)!, /kimlik/);
  for (const s of ["telefonum 05321234567", "10000000147", "sözleşme 20240115000001"]) assert.equal(sensitive(s), undefined);
});

test("health, belief, union, sentence and biometric data are refused: KVKK article 6's special kinds", () => {
  for (const s of ["Diyabet hastasıyım", "HAMİLEYİM", "raporluyum, kanser tedavisi", "engelli raporum var", "sendika üyesiyim", "hükümlüydüm", "dinim İslam", "parmak izim alındı"]) assert.ok(sensitive(s), s);
});

test("what helps a search isn't refused", () => {
  for (const s of ["Dört yıldır aynı işyerinde çalışıyorum", "Haftada 45 saat çalışıyorum", "İnternetten telefon aldım", "Pazar günleri dinleniyorum", "hastane değil, fabrikada işçiyim"]) assert.equal(sensitive(s), undefined, s);
});
