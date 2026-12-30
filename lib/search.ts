const BN = "০১২৩৪৫৬৭৮৯";

/**
 * একই শব্দ মানুষ নানাভাবে লেখে: বাড়ি/বাড়ী, চাঁদা/চাদা, bhai/vai, churi/curi।
 * খোঁজার আগে সব এক রকম করা হয়। টুকরাগুলো আলাদা আলাদা বদলায়, তাই কোন অক্ষর কোথা থেকে এসেছে সেটা mark.ts মিলিয়ে নিতে পারে।
 */
export const PIECES = /([a-z])\1*h*|\P{M}[\p{M}\u200c\u200d]*|[\p{M}\u200c\u200d]+/giu;

const LATIN: Record<string, string> = { v: "b", z: "j", w: "o", q: "k" };
const DOUBLE: Record<string, string> = { ee: "i", oo: "u" };
const BANGLA: [RegExp, string][] = [
  [/[\u200c\u200d\u0981]/g, ""],
  [/^\u09af(?!\u09bc)/, "\u099c"], // য → জ, কিন্তু য় আলাদা
  [/^\u09a1\u09bc/, "\u09b0"], // ড় → র
  [/^[\u09b6\u09b7]/, "\u09b8"], // শ, ষ → স
  [/^\u09a3/, "\u09a8"], // ণ → ন
  [/\u09c0/g, "\u09bf"], // ী → ি
  [/\u09c2/g, "\u09c1"], // ূ → ু
];

function fold(piece: string): string {
  const text = piece.normalize("NFC").toLowerCase();
  if (/^[a-z]/.test(text)) {
    const letters = text.replace(/h+$/, "");
    if (!letters) return "h";
    const one = letters[0]!;
    if (one === "p" && text.endsWith("h")) return "f";
    return DOUBLE[letters] ?? LATIN[one] ?? one;
  }
  if (/^[0-9]$/.test(text)) return BN[Number(text)]!;
  return BANGLA.reduce((t, [from, to]) => t.replace(from, to), text);
}

/** প্রতিটা টুকরা বদলে কী হলো, আর আসল লেখায় সেটা কত লম্বা। */
export const pieces = (text: string) => (text.match(PIECES) ?? []).map((raw) => ({ raw, clean: fold(raw) }));

export const normalize = (text: string) => pieces(text).map((p) => p.clean).join("");

/** প্রতিটা শব্দ কোথাও না কোথাও থাকতে হবে। */
export function search<T>(items: T[], query: string, textOf: (item: T) => string): T[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return items.filter((item) => {
    const text = normalize(textOf(item));
    return words.every((w) => text.includes(w));
  });
}
