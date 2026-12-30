import type { Max, Procedure } from "./types.ts";

const bn = (n: number) => n.toLocaleString("bn-BD");

/** সাজার স্কেলে দাগগুলো। ছোট সাজা আর বড় সাজা দুটোই যাতে পড়া যায়, দাগের ফাঁক সমান না। */
const STOPS: [number, number][] = [[0, 0], [1, 10], [3, 22], [7, 36], [10, 46], [14, 57]];
export const TICKS = [
  { at: 10, label: bn(1) }, { at: 22, label: bn(3) }, { at: 36, label: bn(7) }, { at: 46, label: bn(10) }, { at: 57, label: bn(14) },
  { at: 78, label: "যাবজ্জীবন" }, { at: 100, label: "মৃত্যুদণ্ড" },
];

export function place(max: Max): number {
  if (max === "death") return 100;
  if (max === "life") return 78;
  const next = STOPS.findIndex(([years]) => years >= max);
  if (next < 0) return 57;
  if (next === 0) return 0;
  const [y0, p0] = STOPS[next - 1]!;
  const [y1, p1] = STOPS[next]!;
  return Math.max(2, p0 + ((max - y0) / (y1 - y0)) * (p1 - p0));
}

export function maxText(max: Max): string {
  if (max === "death") return "মৃত্যুদণ্ড";
  if (max === "life") return "যাবজ্জীবন";
  if (max >= 1) return `${bn(max)} বছর জেল`;
  return max < 1 / 12 ? "১ মাসের কম জেল" : `${bn(Math.round(max * 12))} মাস জেল`;
}

const PART = "কোন অংশ, তার ওপর";
const BASE = "মূল অপরাধ যেমন";
const SETTLE = { yes: "নিজেরাই করা যায়", court: "আদালতের অনুমতি লাগে", private: "শুধু ব্যক্তির ক্ষতি হলে", part: PART, base: BASE, no: "করা যায় না" };

export function procedureRows(p: Procedure | undefined): { name: string; value: string | null }[] {
  const pick = (value: Procedure["bail"], yes: string, no: string) => (value === undefined ? null : value === "part" ? PART : value === "base" ? BASE : value ? yes : no);
  return [
    { name: "গ্রেপ্তার", value: pick(p?.arrest, "ওয়ারেন্ট ছাড়াই পারে", "ওয়ারেন্ট লাগে") },
    { name: "জামিন", value: pick(p?.bail, "পাওয়া অধিকার", "আদালতের হাতে") },
    { name: "আপস", value: p?.settle ? SETTLE[p.settle] : null },
  ];
}
