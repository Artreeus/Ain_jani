import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSections } from "../lib/files.ts";
import { lastDay, todayInDhaka } from "../lib/deadline.ts";
import { loadTopics } from "../lib/files.ts";
import { buildLetter, letterParts, LETTERS, lettersFor } from "../lib/letter.ts";
import { markWords } from "../lib/mark.ts";
import { maxText, place } from "../lib/punish.ts";
import { matchRules } from "../lib/rules.ts";
import { buildSummary } from "../lib/summary.ts";
import { createLimiter } from "../lib/limit.ts";
import { search } from "../lib/search.ts";

const sections = loadSections();
const ids = (query: string) => search(sections, query, (s) => [s.law, s.number, s.title, s.meaning].join(" ")).map((s) => s.id);

test("খোঁজা: নম্বর বাংলা বা ইংরেজি, আর দুইভাবে টাইপ করা অক্ষর", () => {
  assert.ok(ids("323").includes("pc-323"));
  assert.deepEqual(ids("323"), ids("৩২৩"));
  assert.ok(ids("দণ্ডবিধি চুরি").includes("pc-379"));
  assert.ok(ids("গাড়ি".normalize("NFD")).includes("rta-66"));
  assert.ok(ids("গাড\u09BCি").includes("rta-66"));
  assert.deepEqual(ids("   "), []);
  assert.deepEqual(ids("জ্যোতিষ"), []);
});

test("খসড়া: খালি ঘরে দাগ থাকে, লেখা ঘর ঠিক জায়গায় বসে", () => {
  const blank = buildLetter("gd", {}, "১ জানুয়ারি, ২০২৭");
  assert.match(blank, /\.{20} থানা/);
  assert.doesNotMatch(blank, /সাক্ষী|undefined/);
  const full = buildLetter("complaint", { name: "রহিম", story: "আমাকে মেরেছে", witness: "করিম" }, "আজ");
  assert.match(full, /মামলা নেওয়ার জন্য/);
  assert.match(full, /আমি রহিম,/);
  assert.match(full, /আমাকে মেরেছে/);
  assert.match(full, /সাক্ষী: করিম/);
  const lost = buildLetter("lost", { items: "ফোন" }, "আজ");
  assert.match(lost, /হারিয়ে গেছে:\n\nফোন/);
  assert.doesNotMatch(lost, /অভিযোগ:/);
});

test("সীমা: ভরে গেলে আটকায়, সময় গেলে ছাড়ে", () => {
  let now = 0;
  const limiter = createLimiter(2, 1000, () => now);
  limiter.hit("a");
  assert.equal(limiter.full("a"), false);
  limiter.hit("a");
  assert.equal(limiter.full("a"), true);
  assert.equal(limiter.full("b"), false);
  now = 1000;
  assert.equal(limiter.full("a"), false);
  limiter.hit("a");
  limiter.hit("a");
  limiter.clear("a");
  assert.equal(limiter.full("a"), false);
});

test("চিঠি: সব ধরনের চিঠিতে প্রতিটা ঘর কাজে লাগে, আর লেখা অংশ আলাদা চেনা যায়", () => {
  for (const { id, what, who } of LETTERS) {
    const fields = Object.fromEntries([...what, ...who].map((f) => [f.key, `<${f.key}>`]));
    const text = buildLetter(id, fields, "আজ");
    for (const f of [...what, ...who]) assert.ok(text.includes(`<${f.key}>`), `${id}: ${f.key}`);
    assert.doesNotMatch(text, /[\u0001-\u0003]|undefined/);
    assert.ok(letterParts(id, {}, "আজ").some((p) => p.state === "blank"));
    assert.ok(!letterParts(id, fields, "আজ").some((p) => p.state === "blank"));
  }
});

test("চিঠি: প্রতিটা ঘটনার উত্তর থেকে ঠিক চিঠি আসে, আর সব চিঠি কোথাও না কোথাও কাজে লাগে", () => {
  const known = new Set(LETTERS.map((l) => l.id));
  const used = new Set<string>(["lost"]);
  for (const topic of loadTopics()) {
    const choices = [{}, ...topic.questions.flatMap((q) => q.options.map((o) => ({ [q.id]: [o.id] })))];
    for (const answers of choices) {
      const letters = lettersFor(topic, answers);
      for (const id of letters) { assert.ok(known.has(id), `${topic.id}: ${id}`); used.add(id); }
    }
    if (topic.door === "victim") assert.ok(lettersFor(topic, {}).length, topic.id);
  }
  assert.deepEqual([...known].filter((id) => !used.has(id)), []);
  const topic = (id: string) => loadTopics().find((t) => t.id === id)!;
  assert.equal(lettersFor(topic("fraud-money"), { how: ["cheque"] })[0], "cheque");
  assert.equal(lettersFor(topic("child-marriage"), {})[0], "childmarriage");
  assert.equal(lettersFor(topic("bribe-official"), { what: ["delay"] })[0], "rti");
  assert.deepEqual(lettersFor(topic("wages-job"), { job: ["gov"] }), []);
});

test("সময়সীমা: দিন আর মাস গোনা", () => {
  assert.equal(lastDay("2026-12-30", { days: 30 }), "2027-01-29");
  assert.equal(lastDay("2027-01-31", { months: 1 }), "2027-02-28");
  assert.equal(lastDay("2028-01-31", { months: 1 }), "2028-02-29");
  assert.equal(lastDay("2026-08-31", { months: 6 }), "2027-02-28");
  assert.equal(lastDay("2026-02-28", { months: 12 }), "2027-02-28");
  // UTC-তে আগের দিন, কিন্তু ঢাকায় পরের দিন শুরু হয়ে গেছে।
  assert.equal(todayInDhaka(new Date("2026-12-30T19:00:00Z")), "2026-12-31");
});

test("দাগানো: যে শব্দ থেকে বিষয় ধরা গেছে শুধু সেটা, আর লেখা একটুও বদলায় না", () => {
  const text = "কালকে বাজারে Thappor মারছে, গাড়ি ভাঙছে। আমার";
  const parts = markWords(text, ["thappor", "গাড়ি", "মার"]);
  assert.equal(parts.map((p) => p.text).join(""), text);
  assert.deepEqual(parts.filter((p) => p.hit).map((p) => p.text.normalize("NFC")), ["Thappor", "মারছে", "গাড়ি".normalize("NFC")]);
  assert.deepEqual(markWords("গা\u09DC\u09BF", ["গাড়ি"]).map((p) => p.hit), [true]);
  assert.deepEqual(markWords("", ["ক"]), []);
});

test("সাজার স্কেল: বেশি সাজা সবসময় বেশি দূরে, আর প্রতিটা ধারার সাজা লেখায় পড়া যায়", () => {
  const order = [0.08, 0.25, 0.5, 1, 2, 3, 5, 7, 10, 14, "life", "death"] as const;
  const at = order.map(place);
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.equal(new Set(at).size, at.length);
  assert.equal(maxText(0.25), "৩ মাস জেল");
  assert.equal(maxText(7), "৭ বছর জেল");
});

test("উকিলের কাগজ: উত্তর, ধারা আর কোনটা বাকি সব থাকে", () => {
  const topic = loadTopics().find((t) => t.id === "traffic")!;
  const answers = { reason: ["signal"] };
  const found = matchRules(topic, answers).map((rule) => ({ rule, section: sections.find((s) => s.id === rule.section)! }));
  const text = buildSummary({ topic, story: "", answers, found, steps: topic.steps, evidence: topic.evidence, done: [topic.steps[0]!.title], today: "আজ" });
  assert.match(text, /সিগন্যাল/);
  assert.match(text, /ধারা ৮৫/);
  assert.match(text, /\[হয়েছে\]/);
  assert.match(text, /উত্তর নেই/);
  assert.doesNotMatch(text, /নিজের কথায়|undefined/);
});
