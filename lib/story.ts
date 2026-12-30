import { normalize } from "./search.ts";
import type { Answers, Question, Rule, Topic } from "./types.ts";

// মানুষের লেখা থেকে কোন ধারায় পড়তে পারে সেটা বের করে। পুরোটাই ফোনের ভেতরে চলে, কোনো AI নেই।
// ধাপ: ঘটনা চেনা → লেখায় যে উত্তরগুলো আছে সেগুলো ধরা → নিয়ম মেলানো। যা লেখা নেই তা আন্দাজ করে না, প্রশ্ন করে।

type Clue = { parts: string[]; weak: boolean; negative: boolean; raw: string[]; age?: [number, number] };
export type Reading = { answers: Answers; words: string[] };
export type Guess = { topic: Topic; hits: number; words: string[] };
export type Condition = { question: Question; options: string[] };
export type Likely = { section: string; rule: Rule; topic: string; fits: boolean; need: Condition[] };

const WORD = /[\p{L}\p{M}\p{N}]/u;
// য় এখানে দুই অক্ষরে লেখা, normalize-এর পরে লেখাটা যেমন হয়।
const NEGATIVE = /(^|\s)(না|নাই|নাহ|নেই|ন\u09af\u09bc|na|nai|nei|noy)(\s|$)|(েনি|\u09af\u09bcনি|ইনি|িনি|োনি|eni|oni)(\s|$)/;
/** "না দিলে", "না থাকার জন্য": এখানে "না" আগের কথাটা বাতিল করে না। */
const BEFORE = /(লে|\u09bf\u09af\u09bcে|তে|le|iye)$|^(থাক|thak|tak)/;
/** "বেতন দেয় না", "টাকা পাই নাই": না দেওয়াটাই এখানে অভিযোগ, তাই আগের শব্দটা বাতিল হয় না। */
const REFUSED = /^(দে|দি|পাই|পাচ্|পাও|চা\u09af\u09bc|মানে|dey|di|pai|pac|cay|mane)/;
const NOT_NEGATIVE = /^(তিনি|চিনি|ইনি|উনি|tini|cini|uni|ini)$/;

const cache = new Map<string, Clue>();

/**
 * একটা সূত্র: "হাড় + ভাঙ" মানে একই বাক্যে দুইটাই আছে; শুরুতে ~ মানে দুর্বল,
 * একই প্রশ্নে স্পষ্ট কিছু না পেলে তবেই ধরা হয়। "#10-15" মানে ১০ থেকে ১৫ বছর বয়স।
 */
function clue(text: string): Clue {
  let found = cache.get(text);
  if (!found) {
    const weak = text.startsWith("~");
    const age = text.match(/^#(\d+)-(\d+)$/);
    if (age) {
      found = { parts: [], raw: [], weak: false, negative: false, age: [Number(age[1]), Number(age[2])] };
      cache.set(text, found);
      return found;
    }
    const raw = (weak ? text.slice(1) : text).split("+").map((p, i, all) => (i < all.length - 1 ? p.trim() : p.trimStart()));
    const parts = raw.map(normalize);
    found = { parts, weak, raw, negative: parts.some((p) => NEGATIVE.test(p)) };
    cache.set(text, found);
  }
  return found;
}

/** শব্দের শুরু থেকে মিলতে হবে, নইলে "গ্রেপ্তার"-এর ভেতরে "রেপ" আর "আমার"-এর ভেতরে "মার" মিলে যায়। */
function wordAt(text: string, part: string): number {
  for (let at = text.indexOf(part); at >= 0; at = text.indexOf(part, at + 1)) {
    // "৫ জন" যেন "১৫ জন"-এ, আর "class 1" যেন "class 10"-এ না মেলে।
    if ((at === 0 || !WORD.test(text[at - 1]!)) && !(/[০-৯]$/.test(part) && /[০-৯]/.test(text[at + part.length] ?? ""))) return at;
  }
  return -1;
}

/** "রক্ত বের হয়নি", "অস্ত্র ছিল না": শব্দটার পরের তিন শব্দের মধ্যে না থাকলে সেটা ঘটেনি। */
function denied(sentence: string, end: number): boolean {
  const rest = sentence.slice(end).split(",")[0]!.split(/\s+/);
  return rest.slice(0, 4).some((w, i) => NEGATIVE.test(w) && !NOT_NEGATIVE.test(w)
    && !(/^(না|na)$/.test(w) && BEFORE.test(rest[i + 1] ?? "")) && !REFUSED.test(w) && !REFUSED.test(rest[i - 1] ?? ""));
}

/** শেষে ফাঁকা জায়গা দেওয়া শব্দ ("চড় ") বাক্যের শেষেও যেন মেলে। */
const sentences = (story: string) => normalize(story).split(/[।.!?\n;]+/).filter((s) => s.trim()).map((s) => ` ${s.trim().replace(/,/g, " , ")} `);

// "১২ বছরের মেয়ে", "বয়স ১২" মানে বয়স; "২ বছর ধরে", "৩ বছরের বেতন" মানে সময়।
const AGE = [/(?:\u09ac\u09af\u09bcস|boyos|age)\S*\s+(?:\S+\s+)?([০-৯]{1,2})(?![০-৯])/g, /([০-৯]{1,2})\s*(?:বছরের|বছর \u09ac\u09af\u09bcস|bocorer|bocor er|bocor boyos)(?!\s*(?:সংসার|বেতন|বারা|ভারা|চুক্তি|সম্পর্ক|জেল|সাজা|পুর|songsar|beton|bara|jel|saja))/g];
const agesIn = (line: string) => AGE.flatMap((re) => [...line.matchAll(re)].map((m) => Number([...m[1]!].map((d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).join(""))));

function has(lines: string[], c: Clue, checkDenied: boolean): boolean {
  const { age } = c;
  if (age) return lines.some((line) => agesIn(line).some((n) => n >= age[0] && n <= age[1]));
  return lines.some((line) => {
    let end = 0;
    for (const part of c.parts) {
      const at = wordAt(line, part);
      if (at < 0) return false;
      end = Math.max(end, at + part.length);
    }
    return !checkDenied || c.negative || !denied(line, end);
  });
}

/** কোন ঘটনার সাথে মেলে, সবচেয়ে বেশি মিল আগে। সমান হলে যার মেলা শব্দগুলো বেশি লম্বা, মানে বেশি নির্দিষ্ট। */
export function rankTopics(story: string, topics: Topic[]): Guess[] {
  const lines = sentences(story);
  if (!lines.length) return [];
  return topics
    .map((topic) => ({ topic, found: topic.keywords.map(clue).filter((c) => has(lines, c, false)) }))
    .filter((g) => g.found.length)
    .map(({ topic, found }) => ({ topic, hits: found.length, words: found.flatMap((c) => c.raw), length: found.flatMap((c) => c.parts).join("").length }))
    .sort((a, b) => b.hits - a.hits || b.length - a.length)
    .map(({ topic, hits, words }) => ({ topic, hits, words }));
}

export const guessTopic = (story: string, topics: Topic[]): string | null => rankTopics(story, topics)[0]?.topic.id ?? null;

/** লেখায় যে প্রশ্নের উত্তর পরিষ্কার আছে শুধু সেগুলো। দুই রকম উত্তর মিললে ফাঁকা থাকে, মানুষকে জিজ্ঞেস করা হয়। */
export function readAnswers(story: string, topic: Topic): Reading {
  const lines = sentences(story);
  const answers: Answers = {};
  const words: string[] = [];
  for (const q of topic.questions) {
    const seen = q.options.map((o) => {
      const found = (o.words ?? []).map(clue).filter((c) => has(lines, c, true));
      return { id: o.id, strong: found.filter((c) => !c.weak), weak: found.filter((c) => c.weak) };
    });
    const strong = seen.filter((s) => s.strong.length);
    const picked = q.multi ? seen.filter((s) => s.strong.length || s.weak.length) : strong.length ? strong : seen.filter((s) => s.weak.length);
    if (!picked.length || (!q.multi && picked.length > 1)) continue;
    answers[q.id] = picked.map((p) => p.id);
    words.push(...picked.flatMap((p) => [...p.strong, ...p.weak]).flatMap((c) => c.raw));
  }
  return { answers, words };
}

/**
 * এ পর্যন্ত যা জানা তাতে কোন ধারাগুলো সম্ভব। যেটার সব শর্ত জানা সেটা fits,
 * বাকিগুলোর সাথে থাকে কোন উত্তরটা পেলে সেটা লাগবে। উল্টো উত্তর থাকলে ধারাটা বাদ।
 */
export function likely(topic: Topic, answers: Answers): Likely[] {
  const best = new Map<string, Likely>();
  for (const rule of topic.rules) {
    const need: Condition[] = [];
    let possible = true;
    for (const [id, wanted] of Object.entries(rule.when)) {
      const given = answers[id];
      if (given?.length) {
        if (!given.some((g) => wanted.includes(g))) possible = false;
      } else {
        const question = topic.questions.find((q) => q.id === id)!;
        need.push({ question, options: wanted });
      }
    }
    if (!possible) continue;
    const now: Likely = { section: rule.section, rule, topic: topic.id, fits: need.length === 0, need };
    const seen = best.get(rule.section);
    if (!seen || gap(now) < gap(seen)) best.set(rule.section, now);
  }
  return [...best.values()].sort((a, b) => order(a) - order(b));
}

/** একই ধারার কয়েকটা নিয়মের মধ্যে যেটায় সবচেয়ে কম জানা বাকি */
const gap = (l: Likely) => l.need.length * 2 + Number(l.rule.level === "maybe");
/** দেখানোর ক্রম: একটা উত্তর বাকি থাকা মূল ধারা "লাগতে পারে" ধারার আগে আসে। */
const order = (l: Likely) => l.need.length * 2 + (l.rule.level === "maybe" ? 3 : 0);

/** যে প্রশ্নের উত্তরে সবচেয়ে বেশি ধারা ঠিক হয়। যে প্রশ্নে কোনো ধারা বদলায় না সেটা জিজ্ঞেস করে লাভ নেই। */
export function nextQuestion(topic: Topic, answers: Answers): Question | null {
  const open = likely(topic, answers).filter((l) => !l.fits);
  let best: { q: Question; weight: number } | null = null;
  for (const q of topic.questions) {
    if (answers[q.id]?.length) continue;
    const weight = open.reduce((sum, l) => sum + (l.need.some((n) => n.question.id === q.id) ? (l.rule.level === "main" ? 2 : 1) / l.need.length : 0), 0);
    if (weight > 0 && (!best || weight > best.weight)) best = { q, weight };
  }
  return best?.q ?? null;
}

const COMMON = new Set("আমি আমার আমাকে আমরা আমাদের তার তাকে তারা ওরা সে একজন একটা একটি এই সেই ওই কিন্তু এবং আর তাই করে করেছে করছে হয় হয়েছে হইছে হয়ে গেছে নিয়ে দিয়ে দিছে বলে বলছে থেকে সাথে জন্য কাছে এখন আছে ছিল নাই না কোন কোনো কী কি যে যা লোক মানুষ কালকে আজকে amar ami amake or ora tara ekjon ekta kore korse hoise niye diye bole theke sathe jonno ekhon ase cilo nai na ki je lok".split(" ").map(normalize));

/** কোনো ঘটনা চেনা না গেলে: লেখার আসল শব্দগুলো যে ধারার কথায় আছে। */
export function nearSections<T>(story: string, sections: T[], textOf: (s: T) => { title: string; meaning: string }, limit = 6): T[] {
  const words = [...new Set(normalize(story).split(/[^\p{L}\p{M}\p{N}]+/u))].filter((w) => w.length > 2 && !COMMON.has(w)).map((w) => w.slice(0, Math.max(3, w.length - 2)));
  if (!words.length) return [];
  const score = (t: { title: string; meaning: string }) => {
    const title = normalize(t.title), meaning = normalize(t.meaning);
    return words.reduce((sum, w) => sum + (wordAt(title, w) >= 0 ? 2 : wordAt(meaning, w) >= 0 ? 1 : 0), 0);
  };
  return sections
    .map((s) => ({ s, score: score(textOf(s)) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.s);
}
