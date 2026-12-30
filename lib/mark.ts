import { normalize, pieces } from "./search.ts";

export type Part = { text: string; hit: boolean };

const WORD = /[\p{L}\p{M}\p{N}]/u;

/**
 * লেখার যে শব্দগুলো থেকে বিষয়টা ধরা গেছে সেগুলো আলাদা করে।
 * খোঁজা হয় normalize করা লেখায়, কিন্তু ফেরত যায় আসল অক্ষর, তাই প্রতিটা অক্ষরের আগের জায়গা মনে রাখা লাগে।
 */
export function markWords(text: string, keywords: string[]): Part[] {
  let flat = "";
  const from: number[] = [];
  let at = 0;
  for (const { raw, clean } of pieces(text)) {
    for (let i = 0; i < clean.length; i++) from.push(at);
    flat += clean;
    at += raw.length;
  }
  from.push(text.length);

  const spans: [number, number][] = [];
  for (const keyword of keywords.map(normalize).map((k) => k.trim()).filter(Boolean)) {
    for (let i = flat.indexOf(keyword); i >= 0; i = flat.indexOf(keyword, i + 1)) {
      if (i > 0 && WORD.test(flat[i - 1]!)) continue;
      let end = i + keyword.length;
      while (end < flat.length && WORD.test(flat[end]!)) end++;
      spans.push([from[i]!, from[end]!]);
    }
  }
  spans.sort((a, b) => a[0] - b[0]);

  const parts: Part[] = [];
  let done = 0;
  for (const [start, end] of spans) {
    if (end <= done) continue;
    const begin = Math.max(start, done);
    if (begin > done) parts.push({ text: text.slice(done, begin), hit: false });
    parts.push({ text: text.slice(begin, end), hit: true });
    done = end;
  }
  if (done < text.length) parts.push({ text: text.slice(done), hit: false });
  return parts;
}
