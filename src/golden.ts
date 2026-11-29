import { readFileSync } from "node:fs";

export interface Question { id: string; split: "tune" | "test"; soru: string; madde?: string; alinti?: string; tuzak?: string }
/** For measuring only: the search itself never reads the questions. */
export const golden: Question[] = JSON.parse(readFileSync(new URL("../golden/golden.json", import.meta.url), "utf8"));
