// What memory refuses: identity numbers and the special kinds of data in KVKK article 6.
// shortcut: a word list catches the plain cases only, which is why the user is also shown the text and asked.
/** Matched on lower-case words with one space before each and after the last. */
const KINDS: [string, RegExp][] = [
  ["sağlık", / (hastayım|hastasıyım|hastalığım|hamile|gebe|engelli|kanser|diyabet|şeker hasta|depresyon|psikiyatri|ameliyat|tedavi|raporluyum|teşhis|hiv |ilaç kullan)/],
  ["inanç veya köken", / (dinim|mezhebim|ırkım|etnik|inancım) /],
  ["siyasi görüş, dernek veya sendika", / (sendika|siyasi görüş|parti üye|dernek üye|vakıf üye)/],
  ["mahkûmiyet", / (hükümlü|sabıka|mahkum|mahkûm)/],
  ["cinsel hayat", / cinsel/],
  ["biyometrik veya genetik", / (parmak izi|yüz tanıma|retina|genetik|dna )/],
];
const isIdentity = (d: string): boolean => {
  if (!/^[1-9]\d{10}$/.test(d)) return false;
  const n = [...d].map(Number);
  const odd = n[0] + n[2] + n[4] + n[6] + n[8];
  const even = n[1] + n[3] + n[5] + n[7];
  return (odd * 7 - even + 100) % 10 === n[9] && (odd + even + n[9]) % 10 === n[10];
};

/** The kind of data that must not be kept, if any. */
export function sensitive(text: string): string | undefined {
  if ((text.match(/\d(?:[ .-]?\d)+/g) ?? []).some((run) => isIdentity(run.replace(/\D/g, "")))) return "kimlik numarası";
  const words = ` ${text.toLocaleLowerCase("tr").replace(/[^\p{L}\p{M}\d]+/gu, " ")} `;
  return KINDS.find(([, re]) => re.test(words))?.[0];
}
