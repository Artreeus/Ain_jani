import { coversNumber, splitNumber } from "./number.ts";
import { place } from "./punish.ts";
import { normalize } from "./search.ts";
import type { PaperKind, Section, Term } from "./types.ts";

// মামলার কাগজ বা নোটিশের লেখা থেকে ধারা, কাগজের ধরন, কঠিন কথা আর তারিখ বের করে। সবই ফোনের ভেতরে।
// কাগজে অনেক রকম নম্বর থাকে (মামলা নম্বর, তারিখ, বয়স, টাকা), তাই আশপাশের কথা দেখে তবেই ধারা ধরা হয়।

type Law = Pick<Section, "id" | "law" | "number">;
export type Cited<S extends Law = Law> = {
  /** কাগজে যেভাবে লেখা, বাংলা অঙ্কে */
  label: string;
  /** আইনের নাম। সাইটে না থাকলে কাগজের নামটাই */
  law: string;
  sections: S[];
  /** found = ঠিক এই ধারা, part = ধারাটা আছে কিন্তু এই উপধারা আলাদা করে নেই, missing = সাইটে নেই */
  status: "found" | "part" | "missing";
};
export type Reading<S extends Law = Law> = {
  cited: Cited<S>[];
  /** কাগজে আইনের নাম পাওয়া যায়নি, দণ্ডবিধি ধরে নেওয়া হয়েছে */
  assumed: boolean;
  /** পুরোনো ডিজিটাল বা সাইবার নিরাপত্তা আইনের নাম আছে */
  oldCyber: boolean;
  kind: PaperKind | null;
  terms: Term[];
  /** yyyy-mm-dd */
  dates: string[];
  parts: { text: string; hit: boolean }[];
};

const BN = "০১২৩৪৫৬৭৮৯";
const PENAL = "দণ্ডবিধি, ১৮৬০";
const re = (source: string, flags = "gu") => new RegExp(source.normalize("NFC"), flags);
const L = "[\\p{L}\\p{M}]";

/** কাগজে আইনের নাম নানাভাবে লেখে। null মানে সাইটে এই আইনের ধারা নেই। */
const ALIASES: [string | null, string][] = [
  ["ফৌজদারি কার্যবিধি, ১৮৯৮", "ফৌজদার[িী]\\s+কার্য\\s?বিধি|ফৌ[ঃ:.]\\s?কা[ঃ:.]\\s?বি[ঃ:.]?|cr\\.?\\s?p\\.?\\s?c\\b\\.?|criminal procedure code|code of criminal procedure"],
  [PENAL, "দ(?:ণ্ড|ন্ড|ণ্ঢ)\\s?বিধি|দ[ঃ:.]\\s?বি[ঃ:.]?|প(?:ে|্যা)না(?:ল|েল)\\s?কোড|penal\\s?code|(?<![a-z.])p\\.?\\s?c\\b\\.?"],
  ["নারী ও শিশু নির্যাতন দমন আইন, ২০০০", "নারী\\s+ও\\s+শিশু\\s+নির্যাতন|না[ঃ:.]\\s?(?:ও\\s?)?শি[ঃ:.]\\s?নি[ঃ:.]?"],
  ["মাদকদ্রব্য নিয়ন্ত্রণ আইন, ২০১৮", "মাদক\\s?দ্রব্য|মাদক\\s+আইন|মাদক\\s+নিয়ন্ত্রণ|narcotics"],
  ["সাইবার সুরক্ষা আইন, ২০২৬", "সাইবার\\s+সুরক্ষা|cyber (?:safety|protection)"],
  [null, "সাইবার\\s+নিরাপত্তা|ডিজিটাল\\s+নিরাপত্তা|তথ্য\\s+ও\\s+যোগাযোগ\\s+প্রযুক্তি|আইসিটি\\s+(?:আইন|এ্যাক্ট|অ্যাক্ট)|digital security|cyber security"],
  ["যৌতুক নিরোধ আইন, ২০১৮", "যৌতুক\\s+নিরোধ"],
  ["হস্তান্তরযোগ্য দলিল আইন, ১৮৮১", "হস্তান্তর\\s?যোগ্য\\s+দলিল|এন[.\\s]*আই[.\\s]*(?:এ্যাক্ট|অ্যাক্ট|এক্ট|আইন)|negotiable instruments?|n\\.?\\s?i\\.?\\s+act"],
  ["সড়ক পরিবহন আইন, ২০১৮", "সড়ক\\s+পরিবহন"],
  ["আইনশৃঙ্খলা বিঘ্নকারী অপরাধ (দ্রুত বিচার) আইন, ২০০২", "আইন\\s?[-–]?\\s?শৃ(?:ঙ্খ|ংখ)লা\\s+বিঘ্নকারী(?:\\s+অপরাধ)?(?:\\s*\\(দ্রুত\\s+বিচার\\))?|দ্রুত\\s+বিচার\\s+আইন"],
  ["পর্নোগ্রাফি নিয়ন্ত্রণ আইন, ২০১২", "প(?:র্ন|র্ণ)োগ্রাফ[িী]"],
  ["এসিড অপরাধ দমন আইন, ২০০২", "[এঅ]্?(?:যা)?সিড\\s+(?:অপরাধ|আইন)"],
  ["মানব পাচার ও অভিবাসী চোরাচালান প্রতিরোধ ও দমন আইন, ২০২৬", "মানব\\s?পাচার"],
  ["অস্ত্র আইন, ১৮৭৮", "অস্ত্র\\s+আইন|arms\\s+act"],
  ["বিস্ফোরক দ্রব্য আইন, ১৯০৮", "বিস্ফোরক\\s+(?:দ্রব্য|দ্রব্যাদি|উপাদান\\S*|পদার্থ|আইন)|explosive"],
  ["বিশেষ ক্ষমতা আইন, ১৯৭৪", "বিশেষ\\s+ক্ষমতা\\s+আইন|special\\s+powers?"],
  ["জুয়া প্রতিরোধ আইন, ২০২৬", "জুয়া\\s+(?:প্রতিরোধ|আইন)"],
  ["ভূমি অপরাধ প্রতিরোধ ও প্রতিকার আইন, ২০২৩", "ভূমি\\s+অপরাধ"],
  ["ভোক্তা-অধিকার সংরক্ষণ আইন, ২০০৯", "ভোক্তা[\\s-]*অধিকার"],
  ["বাংলাদেশ টেলিযোগাযোগ নিয়ন্ত্রণ আইন, ২০০১", "টেলিযোগাযোগ"],
  ["বাংলাদেশ শ্রম আইন, ২০০৬", "শ্রম\\s+আইন"],
  ["শিশু আইন, ২০১৩", "শিশু\\s+আইন"],
];
/** নামের বাকিটুকু ("দমন আইন", "নিয়ন্ত্রণ আইন") নামের ভেতরেই ধরা হয়, যাতে সেটা আলাদা আইন মনে না হয়। */
const KNOWN = re(ALIASES.map(([, words]) => `(?:(?:${words})(?:[^।\\n,;০-৯]{0,40}?আইন)?)`).join("|"), "giu");
const EACH = ALIASES.map(([law, words]) => ({ law, test: re(`^(?:${words})`, "iu") }));
/** অচেনা আইন: নামটা দেখানো যায়, কিন্তু নম্বরগুলো দণ্ডবিধির ধরা যাবে না */
const OTHER = re(`(?:${L}+[\\s-]+){1,3}(?:আইন|অধ্যাদেশ|বিধিমালা)(?!${L}*ত)`);
const OLD_CYBER = re("সাইবার\\s+নিরাপত্তা|ডিজিটাল\\s+নিরাপত্তা|digital security|cyber security", "iu");

const LETTER = "(?:বি|সি|ডি|এ|[ক-চ]|[a-f])(?![\\p{L}\\p{M}])";
const TOKEN = `(?!০)[০-৯]{1,3}(?:[-\\s]?${LETTER})?(?:\\s?\\(\\s?[\\p{L}\\p{M}০-৯]{1,4}\\s?\\))*(?![০-৯])`;
const RUN = re(`(?<![০-৯\\p{L}\\p{M}(])${TOKEN}(?:\\s*(?:[/,;+&\\-–]|ও|এবং|and|তৎসহ)\\s*${TOKEN})*`, "giu");
const ONE = re(TOKEN, "giu");

const DHARA_BEFORE = re(`(?:ধারা${L}*|ধাঃ|section|sec\\.?|u/s)\\s*(?:সমূহ|নং|নম্বর)?\\s*[:ঃ;.=\\-–]*\\s*$`, "iu");
const DHARA_AFTER = re("^\\s*(?:নং|নম্বর)?\\s*(?:ধারা|section)", "iu");
const NOT_BEFORE = re("(?:নং|নম্বর|নাম্বার|no\\.?|আর[.ঃ]?|মামলা|মোকদ্দমা|স্মারক|তারিখ|তাং|বয়স|টাকা|মোবাইল|ফোন|রোড|বাড়ি|বাসা|ওয়ার্ড|ক্রমিক|পাতা|বেলা|রাত|সকাল|দুপুর|বিকাল|সময়|আনুমানিক)\\s*[:ঃ.\\-–]*\\s*$", "iu");
/** মাদক আইনের সারণির ক্রমিক দেখতে ধারার মতো, কিন্তু ধারা না */
const TABLE_BEFORE = re("(?:সারণি|সারণী|টেবিল|ক্রমিক|তফসিল)[\\p{L}\\p{M}]*\\s*(?:নং|নম্বর)?\\s*[:ঃ.\\-–]*\\s*$", "iu");
const NOT_AFTER = re("^\\s*(?:টাকা|বছর|বৎসর|দিন|মাস|জন|টি|টা|খানা|তারিখ|ঘটিকা|মিনিট|ঘণ্টা|ঘন্টা|%|হাজার|লাখ|লক্ষ|কোটি|শতক|শতাংশ|নং|নম্বর|/-|ইং|খ্রি)", "iu");
const JOINERS = re("এর|ের|র|ধারা[য়রের]*|অনুযায়ী|মোতাবেক|সালের|সংশোধনী|সংশোধিত|সনের|নং|of|the|act|under|section|u/s|[\\s()\\[\\],.:ঃ;/\\-–।'\"]", "giu");
const BREAKS = re("[,;]|(?<![\\p{L}\\p{M}])(?:ও|এবং|তৎসহ|and)(?![\\p{L}\\p{M}])", "iu");

const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const DATE = re("(?<![০-৯/])([০-৯]{1,2})\\s*[/.\\-–]\\s*([০-৯]{1,2})\\s*[/.\\-–]\\s*([০-৯]{4}|[০-৯]{2}(?=\\s*(?:ইং|খ্রি|তারিখ|তাং|সাল)))(?![০-৯])");
const DATE_AFTER = re("(তারিখ|তাং)(\\s*[:ঃ\\-–]*\\s*)([০-৯]{1,2})\\s*[/.\\-–]\\s*([০-৯]{1,2})\\s*[/.\\-–]\\s*([০-৯]{4}|[০-৯]{2})(?![০-৯])");
const DATE_WORD = re(`([০-৯]{1,2})\\s*(?:ই|শে|লা|রা|ঠা)?\\s+(${MONTHS.map((m) => m.replace("য়ারি", "য়ার[িী]")).join("|")})\\s*,?\\s*([০-৯]{4})`);

const value = (digits: string) => Number([...digits].map((d) => BN.indexOf(d)).join(""));
const toIso = (d: string, m: number, y: string) => {
  const [day, year] = [value(d), value(y) + (y.length === 2 ? 2000 : 0)];
  const date = new Date(Date.UTC(year, m - 1, day));
  return date.getUTCMonth() === m - 1 && year > 1900 && year < 2100 ? date.toISOString().slice(0, 10) : null;
};

const SOUND: Record<string, string> = { এ: "ক", a: "ক", বি: "খ", b: "খ", সি: "গ", c: "গ", ডি: "ঘ", d: "ঘ", ই: "ঙ", e: "ঙ", এফ: "চ", f: "চ" };
type Token = { digits: string; letter: string; subs: string[]; label: string };
function readToken(raw: string): Token {
  const digits = raw.match(/^[০-৯]+/)![0];
  const rest = raw.slice(digits.length).replace(/\s/g, "").replace(/^-/, "");
  const letter = rest.match(/^[^(]*/)![0];
  const swap = (x: string) => SOUND[x] ?? x;
  const subs = [...rest.matchAll(/\(([^)]*)\)/g)].map((m) => swap(m[1]!));
  return { digits, letter: swap(letter), subs, label: digits + swap(letter) + subs.map((s) => `(${s})`).join("") };
}

/** আইনের ভেতরে নম্বরটা খোঁজে। ৩০৪ আর ৩০৪খ আলাদা ধারা, কিন্তু ১১(গ) হলো ১১-এর ভেতরের অংশ। */
function lookup<S extends Law>(sections: S[], law: string, token: Token): Pick<Cited<S>, "sections" | "status"> {
  const own = sections.filter((s) => s.law === law);
  const groups = own.flatMap((section) => splitNumber(section.number).filter((g) => g.join !== "থেকে").map((g) => ({ section, ...readToken(g.digits + g.rest) })))
    .filter((g) => g.digits === token.digits);
  // "৩০৪(খ)" লিখে অনেকে ৩০৪খ বোঝায়।
  const inside = token.letter ? [] : groups.filter((g) => g.letter && g.letter === token.subs[0]);
  if (inside.length) return { sections: inside.map((g) => g.section), status: "found" };
  const same = groups.filter((g) => g.letter === token.letter);
  if (same.length > 1 && same.every((g) => g.subs.length === 0)) {
    // একই নম্বরের দুই ভাগ, যেমন ৫০৬-এর সাধারণ হুমকি আর মেরে ফেলার হুমকি।
    const nth = token.subs[0] ? same[value(token.subs[0]) - 1] : undefined;
    return { sections: (nth ? [nth] : same).map((g) => g.section), status: "found" };
  }
  const fits = same.filter((g) => g.subs.every((x, i) => i >= token.subs.length || x === token.subs[i]));
  if (fits.length) return { sections: fits.map((g) => g.section), status: "found" };
  if (same.length) return { sections: same.map((g) => g.section), status: "part" };
  const range = token.letter ? [] : own.filter((s) => coversNumber(s.number, token.digits));
  return { sections: range, status: range.length ? "found" : "missing" };
}

export function readPaper<S extends Law>(source: string, sections: S[], kinds: PaperKind[] = [], terms: Term[] = []): Reading<S> {
  const text = source.normalize("NFC");
  // সব বদল একই লম্বায়, যাতে দাগ দেওয়ার জায়গা না সরে।
  const flat = text.replace(/[0-9]/g, (d) => BN[Number(d)]!).toLowerCase();
  const blank = (s: string) => " ".repeat(s.length);

  const dates = new Set<string>();
  const keep = (iso: string | null) => { if (iso) dates.add(iso); };
  const plain = flat
    .replace(DATE_AFTER, (all, word: string, gap: string, d: string, m: string, y: string) => { keep(toIso(d, value(m), y)); return word + gap + blank(all.slice(word.length + gap.length)); })
    .replace(DATE, (all, d: string, m: string, y: string) => { keep(toIso(d, value(m), y)); return blank(all); })
    .replace(DATE_WORD, (all, d: string, month: string, y: string) => { keep(toIso(d, MONTHS.findIndex((m) => month.slice(0, 2) === m.slice(0, 2) && month.length === m.length) + 1, y)); return blank(all); })
    // সাল, ফোন নম্বর আর লম্বা মামলা নম্বর।
    .replace(re("[০-৯]{4,}"), blank);

  const laws: { start: number; end: number; law: string | null; name: string }[] = [];
  const rest = plain.replace(KNOWN, (all: string, ...args) => {
    const start = args.find((a) => typeof a === "number") as number;
    laws.push({ start, end: start + all.length, law: EACH.find((e) => e.test.test(all))!.law, name: all.trim() });
    return " ".repeat(all.length);
  });
  for (const m of rest.matchAll(OTHER)) {
    const name = m[0].replace(re(`^(?:.*\\s)?(?:ধারা${L}*|সালের|তৎসহ|এবং|ও)\\s+`, "u"), "").trim();
    const own = sections.find((s) => s.law.startsWith(name));
    laws.push({ start: m.index, end: m.index + m[0].length, law: own?.law ?? null, name });
  }
  laws.sort((a, b) => a.start - b.start);

  const letters = plain.replace(re("[০-৯\\s/,;+&()\\-–.।:ঃ]|ধারা|ও|এবং", "gu"), "").replace(re(LETTER, "giu"), "");
  const onlyNumbers = letters.length === 0;
  const near = (gap: string) => gap.replace(JOINERS, "").replace(re("ও|এবং|তৎসহ|and", "giu"), "").length <= 3 && !/\n\s*\n/.test(gap);

  const cited: Cited<S>[] = [];
  const spans: [number, number][] = [];
  let assumed = false;
  let last: { end: number; law: { law: string | null; name: string } } | null = null;

  for (const run of plain.matchAll(RUN)) {
    const start = run.index;
    const end = start + run[0].length;
    const before = plain.slice(0, start);
    const after = plain.slice(end);
    const tokens = [...run[0].matchAll(ONE)].map((m) => ({ at: start + m.index, length: m[0].length, ...readToken(m[0]) }));
    if (/^\s*[/-]\s*[০-৯]/.test(after) || laws.some((l) => l.start < end && l.end > start)) continue;

    const dhara = DHARA_BEFORE.test(before) || DHARA_AFTER.test(after);
    if (TABLE_BEFORE.test(before)) continue;
    if (!dhara && (NOT_BEFORE.test(before) || NOT_AFTER.test(after))) continue;

    const left = laws.filter((l) => l.end <= start).at(-1);
    const right = laws.find((l) => l.start >= end);
    const leftGap = left && plain.slice(left.end, start);
    const rightGap = right && plain.slice(end, right.start);
    const score = (gap: string | undefined) => (gap === undefined || !near(gap) ? Infinity : gap.trim().length + (BREAKS.test(gap) ? 50 : 0));
    const [l, r] = [score(leftGap), score(rightGap)];
    let law: { law: string | null; name: string } | null = l === Infinity && r === Infinity ? null : l <= r ? left! : right!;
    if (!law && last && near(plain.slice(last.end, start))) law = last.law;

    if (!law && !dhara && !onlyNumbers) {
      // আশপাশে কিছু না থাকলে শুধু "১৪৩/৩২৩/৩৪"-এর মতো পরিষ্কার তালিকাই ধরা হয়।
      const list = run[0].includes("/") && tokens.length > 1 && tokens.every((t) => t.digits.length > 1 && lookup(sections, PENAL, t).status !== "missing");
      if (!list) continue;
    }
    if (!law) assumed = true;
    last = { end, law: law ?? { law: PENAL, name: PENAL } };
    for (const token of tokens) {
      spans.push([token.at, token.at + token.length]);
      const name = last.law.law ?? last.law.name;
      if (cited.some((c) => c.label === token.label && c.law === name)) continue;
      cited.push({ label: token.label, law: name, ...(last.law.law ? lookup(sections, last.law.law, token) : { sections: [], status: "missing" as const }) });
    }
  }

  const folded = ` ${normalize(text).replace(/\s+/g, " ")}`;
  const letter = /[\p{L}\p{M}]/u;
  // শেষে ফাঁকা জায়গা মানে পুরো শব্দ, নইলে "সমন" দিয়ে "সমন্বয়"-ও ধরা পড়ে।
  const at = (word: string) => {
    const w = normalize(word.trim());
    for (let i = folded.indexOf(w); i >= 0; i = folded.indexOf(w, i + 1)) {
      if (!letter.test(folded[i - 1] ?? " ") && !(word.endsWith(" ") && letter.test(folded[i + w.length] ?? " "))) return i;
    }
    return Infinity;
  };
  // কাগজের নাম ওপরে থাকে, তাই যেটা আগে আসে সেটাই ধরন।
  const first = (words: string[]) => Math.min(...words.map(at));
  const kind = kinds.map((k) => ({ k, at: first(k.words) })).filter((x) => x.at < Infinity).sort((a, b) => a.at - b.at)[0]?.k ?? null;

  spans.sort((a, b) => a[0] - b[0]);
  const parts: Reading["parts"] = [];
  let done = 0;
  for (const [from, to] of spans) {
    if (from > done) parts.push({ text: text.slice(done, from), hit: false });
    parts.push({ text: text.slice(from, to), hit: true });
    done = to;
  }
  if (done < text.length) parts.push({ text: text.slice(done), hit: false });

  return {
    cited, assumed, kind, parts,
    oldCyber: OLD_CYBER.test(plain),
    terms: terms.map((t) => ({ t, at: first(t.words) })).filter((x) => x.at < Infinity).sort((a, b) => a.at - b.at).map((x) => x.t),
    dates: [...dates].sort(),
  };
}

type Weighed = Law & Pick<Section, "max" | "procedure">;
/** সব ধারা একসাথে দেখলে কী দাঁড়ায়: সবচেয়ে বড় সাজা আর জামিন। */
export function weigh<S extends Weighed>(cited: Cited<S>[]) {
  // "part" মানে উপধারাটা আলাদা করে লেখা নেই, তাই সেটা দিয়ে হিসাব হয় না।
  const known = cited.filter((c) => c.status === "found").flatMap((c) => c.sections);
  const heaviest = known.filter((s) => s.max !== undefined).sort((a, b) => place(b.max!) - place(a.max!))[0];
  const by = (test: (bail: NonNullable<Section["procedure"]>["bail"]) => boolean) =>
    [...new Set(cited.filter((c) => c.status === "found" && c.sections.some((s) => test(s.procedure?.bail))).map((c) => c.label))];
  return {
    heaviest,
    court: by((b) => b === false || b === "part"),
    allowed: by((b) => b === true),
    /** জামিনের কথা জানা নেই এমন নম্বর। ৩৪ বা ১৪৯-এর মতো ধারার নিজের জামিন হয় না, তাই সেগুলো এখানে না। */
    unknown: cited.filter((c) => c.status !== "found" || c.sections.some((s) => s.max !== undefined && s.procedure?.bail === undefined)).map((c) => c.label),
  };
}
