// What memory refuses: identity numbers and the special kinds of data in KVKK article 6.
// shortcut: a word list catches plain wordings only, so the user is also shown the text and asked; a local classifier once memory holds more than a few lines.
/** Matched on lower-case words, i for both i and ı, with one space before each and after the last. */
const KINDS: [string, RegExp][] = [
  ["sağlık", / (hastayim|hastasi(yim| ol)|hastaligi|hamile|gebe|engelli(yim|ler)? |kanser|diyabet|şeker hasta|astim |depresyon|psikiyatri|ameliyat|tedavi|raporluyum|teşhis|hiv |aids |ilaç kullan)/],
  ["ırk veya etnik köken", / (irkim|etnik|kürdüm|türküm|ermeniyim|rumum|çerkesim|arabim|lazim |romanim) ?/],
  ["inanç", / (dinim|mezheb|inancim|alevi|sünni|müslüman|hristiyan|hiristiyan|yahudi|ateist|deist) ?/],
  ["kılık kıyafet", / (başörtü|türban|çarşaf giy|peçe)/],
  ["siyasi görüş, dernek veya sendika", / (sendika|siyasi|parti(ye|si)? üye|partili|dernek|derneği|vakif üye|(chp|akp|ak parti|mhp|hdp|dem|iyi parti|tip|tkp) (üye|li))/],
  ["mahkûmiyet", / (hükümlü|sabika|mahkum|mahkûm|hapis|cezaevi|denetimli serbest)/],
  ["cinsel hayat", /(cinsel| lezbiyen| gey | biseksüel| trans(im|seksüel| bireyi))/],
  ["biyometrik veya genetik", / (parmak iz|yüz tanima|retina|genetik|dna )/],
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
  // Eleven digits in any run of neighbouring numbers, however they are spaced.
  for (const [run] of text.matchAll(/\d(?:[^\p{L}\d]*\d)*/gu)) {
    const digits = run.replace(/\D/g, "");
    const starts = [...run.matchAll(/\d+/g)].reduce<number[]>((at, [group]) => [...at, at.at(-1)! + group.length], [0]);
    if (starts.some((s) => starts.includes(s + 11) && isIdentity(digits.slice(s, s + 11)))) return "kimlik numarası";
  }
  const words = ` ${text.toLocaleLowerCase("tr").replaceAll("ı", "i").replace(/[^\p{L}\p{M}\d]+/gu, " ")} `;
  return KINDS.find(([, re]) => re.test(words))?.[0];
}
