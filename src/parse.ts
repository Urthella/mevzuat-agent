// Splits a law's page on mevzuat.gov.tr into its articles, each with its heading and footnotes.

export interface Article {
  /** "4857/53", "6502/47/A", "4857/ek-1", "4857/geçici-6". */
  id: string;
  law: number;
  heading: string;
  text: string;
  repealed: boolean;
  /** Amendments and current amounts often live only here. */
  footnotes: string[];
}

const ENTITIES: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—" };

function lines(html: string): string[] {
  return html
    .replace(/<(style|script|head)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/[\r\n]+/g, " ")
    .replace(/<\/(p|div|tr|h\d)>|<br[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, d) => String.fromCodePoint(parseInt(d, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, e) => ENTITIES[e] ?? m)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

// 4857's article 87 is repealed and printed with no dash.
const ARTICLE = /^(EK |GEÇİCİ |Ek |Geçici )?(?:MADDE|Madde) (\d+(?:\/[A-Z])?)\s*(?:[-–—]|\(Mülga)/;
const MARK = /\s*\[(\d+)\]/g;
/** A line of running text ends in punctuation or a note in parentheses; a heading doesn't. */
const isHeading = (l: string) => !/[.;:,)”"]$|^\(/.test(l.replace(MARK, "").trim());

export function parseLaw(law: number, html: string): Article[] {
  const all = lines(html);
  // After the last article: amendment tables, lists of posts, and this year's amounts of fines.
  const end = all.findIndex((l) => l.startsWith(`${law} SAYILI `) || l.endsWith(") SAYILI CETVEL"));
  if (end < 0) throw new Error(`${law}: no amendment table ends the articles`);
  const notes = new Map<string, string>();
  let note = "";
  for (const l of all.slice(end)) {
    const m = l.match(/^\[(\d+)\] (.*)/);
    if (m) notes.set((note = m[1]), m[2]);
    else if (note) notes.set(note, `${notes.get(note)} ${l}`);
  }
  const body = all.slice(0, end);
  const starts = body.flatMap((l, i) => (ARTICLE.test(l) ? [i] : []));
  return starts.map((start, k) => {
    const own = body.slice(start, starts[k + 1] ?? body.length);
    while (own.length > 1 && isHeading(own.at(-1)!)) own.pop();
    const before = body[start - 1];
    const heading = isHeading(before) ? before : "";
    const raw = own.join("\n");
    const [, prefix, number] = body[start].match(ARTICLE)!;
    const kind = prefix ? `${prefix.trim().toLocaleLowerCase("tr")}-` : "";
    const cited = [...`${heading}\n${raw}`.matchAll(MARK)].map((m) => notes.get(m[1]));
    return {
      id: `${law}/${kind}${number}`,
      law,
      heading: heading.replace(MARK, "").trim(),
      // Some footnote marks on the pages lost their brackets.
      text: raw.replace(MARK, "").replace(/(\p{L}\.(?=\d+$)|\(…\))\d+/gmu, "$1"),
      repealed: /^[^(]*\(Mülga\s*:[^)]*\)$/.test(raw.replace(MARK, "").trim()),
      footnotes: [...new Set(cited.filter((f) => f !== undefined))],
    };
  });
}
