import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCards, loadDrills, loadFacts, loadPapers, loadSections, loadStages, loadTerms, loadTopics } from "../lib/files.ts";
import { LETTERS } from "../lib/letter.ts";
import { cleanAnswers, matches, matchRules, unanswered } from "../lib/rules.ts";
import type { Answers, Topic, When } from "../lib/types.ts";

const sections = loadSections();
const topics = loadTopics();
const assault = topics.find((t) => t.id === "physical-assault")!;
const harassment = topics.find((t) => t.id === "street-harassment")!;

const found = (topic: Topic, answers: Answers) =>
  Object.fromEntries(matchRules(topic, answers).map((r) => [r.section, r.level]));
const hit = (injury: string, weapon: string, intent = "no", threat = "none", group = "one") =>
  found(assault, { injury: [injury], weapon: [weapon], intent: [intent], threat: [threat], group: [group], shame: ["no"] });

test("লেখার প্রতিটা উল্লেখ আসল ধারা, প্রশ্ন আর অপশনে যায়", () => {
  const ids = new Set(sections.map((s) => s.id));
  assert.equal(ids.size, sections.length);
  for (const topic of topics) {
    const check = (when: When | undefined) => {
      for (const [q, options] of Object.entries(when ?? {})) {
        const question = topic.questions.find((x) => x.id === q);
        assert.ok(question, `${topic.id}: ${q}`);
        for (const o of options) assert.ok(question.options.some((x) => x.id === o), `${topic.id}: ${q}.${o}`);
      }
    };
    for (const rule of topic.rules) {
      assert.ok(ids.has(rule.section), rule.section);
      check(rule.when);
    }
    for (const part of [...topic.notes, ...topic.steps, ...topic.evidence]) check(part.when);
    assert.equal(new Set(topic.questions.map((q) => q.id)).size, topic.questions.length);
    for (const q of topic.questions) assert.equal(new Set(q.options.map((o) => o.id)).size, q.options.length, `${topic.id}: ${q.id}`);
    // React এই লেখাগুলোকেই key ধরে, তাই এক বিষয়ে দুইবার থাকা যাবে না।
    for (const texts of [topic.notes.map((n) => n.text), topic.steps.map((s) => s.title), topic.evidence.map((e) => e.text)]) {
      assert.equal(new Set(texts).size, texts.length, topic.id);
    }
  }
  for (const fact of loadFacts()) if (fact.section) assert.ok(ids.has(fact.section), fact.id);
  for (const card of loadCards()) {
    assert.ok(topics.some((t) => t.id === card.topic), card.id);
    for (const id of card.sections) assert.ok(ids.has(id), id);
  }
  const stages = loadStages();
  for (const stage of stages) for (const id of stage.sections) assert.ok(ids.has(id), `${stage.id}: ${id}`);
  for (const paper of loadPapers()) {
    assert.ok(!paper.topic || topics.some((t) => t.id === paper.topic), paper.id);
    assert.ok(!paper.stage || stages.some((s) => s.id === paper.stage), paper.id);
    assert.ok(!paper.letter || LETTERS.some((l) => l.id === paper.letter), paper.id);
  }
  for (const drill of loadDrills()) {
    assert.ok(topics.some((t) => t.id === drill.topic), drill.id);
    for (const turn of drill.turns) {
      assert.ok(turn.options.some((o) => o.good === 2), `${drill.id}: ${turn.say}`);
      for (const o of turn.options) assert.ok(!o.section || ids.has(o.section), `${drill.id}: ${o.section}`);
    }
  }
  // একই id দুই ধরনের লেখায় থাকলে ডাটাবেজে একটা আরেকটার ওপর বসে।
  const every = [sections, topics, loadFacts(), loadCards(), loadPapers(), loadTerms(), stages, loadDrills()].flat().map((x) => x.id);
  assert.equal(new Set(every).size, every.length);
});

test("প্রতিটা ধারার উৎস আছে, আর প্রতিটা ধারা কোথাও না কোথাও কাজে লাগে", () => {
  const used = new Set([
    ...topics.flatMap((t) => t.rules.map((r) => r.section)),
    ...loadFacts().map((f) => f.section),
    ...loadCards().flatMap((c) => c.sections),
    ...loadStages().flatMap((s) => s.sections),
    ...loadDrills().flatMap((d) => d.turns.flatMap((t) => t.options.map((o) => o.section))),
  ]);
  for (const s of sections) {
    assert.ok(/^https?:\/\//.test(s.sourceUrl) && s.sourceNote, s.id);
    assert.ok(s.kind === "offence" || !s.punishment, s.id);
  }
  const unused = sections.filter((s) => !used.has(s.id)).map((s) => s.id);
  // এগুলো ঘটনা থেকে আসে না: মামলার কাগজে নম্বর থাকলে (lib/paper.ts) বা আইনের তালিকায় খুঁজলে দেখা যায়।
  assert.deepEqual(unused.sort(), [
    "arms-19", "arms-19A", "exp-3", "exp-4", "exp-5", "nsa-30", "pc-109", "pc-120B", "pc-143", "pc-144", "pc-148", "pc-149", "pc-188", "pc-201",
    "pc-212", "pc-224", "pc-225", "pc-332", "pc-333", "pc-356", "pc-382", "pc-397", "pc-399", "pc-409", "pc-412", "pc-417", "pc-424",
    "pc-426", "pc-440", "pc-454", "pc-457", "pc-461", "pc-467", "pc-477A", "pc-511", "spa-15", "spa-25B", "spa-25D",
  ]);
});

/** একটা বিষয়ের সব প্রশ্নের সব সমাবেশ; একাধিক-উত্তরের প্রশ্নে একটা করে। */
function* combos(topic: Topic, index = 0, picked: Answers = {}): Generator<Answers> {
  const q = topic.questions[index];
  if (!q) return void (yield picked);
  for (const o of q.options) yield* combos(topic, index + 1, { ...picked, [q.id]: [o.id] });
}

test("প্রতিটা বিষয়ে যেকোনো উত্তরে করণীয় আর প্রমাণের তালিকা খালি থাকে না, আর প্রতিটা নিয়ম কখনো না কখনো লাগে", () => {
  for (const topic of topics) {
    const seen = new Set<unknown>();
    for (const answers of combos(topic)) {
      for (const rule of topic.rules) if (matches(rule.when, answers)) seen.add(rule);
      for (const n of topic.notes) if (matches(n.when, answers)) seen.add(n);
      assert.ok(topic.steps.some((s) => matches(s.when, answers)), topic.id);
      assert.ok(topic.evidence.some((e) => matches(e.when, answers)), topic.id);
    }
    for (const part of [...topic.rules, ...topic.notes]) assert.ok(seen.has(part), `${topic.id}: ${JSON.stringify(part)}`);
  }
});

const topicOf = (id: string) => topics.find((t) => t.id === id)!;

test("কোন উত্তরে কোনো ধারা মেলে না, সেটা জানা তালিকা", () => {
  const empty: Record<string, number> = {};
  for (const topic of topics) {
    for (const answers of combos(topic)) if (!matchRules(topic, answers).length) empty[topic.id] = (empty[topic.id] ?? 0) + 1;
  }
  // নিখোঁজ, কর্তৃপক্ষকে সত্যি বলা, পুরুষের ওপর মানসিক চাপ, বিশেষ আইনের বাইরের
  // ভুক্তভোগী, শুধু তাকানো, কারণ না জানা মন ভাঙা, শ্রম আইনের বাইরের চাকরি, পুরুষকে শুধু বাজে কথা। প্রতিটায় নোটে কারণ বলা আছে।
  assert.deepEqual(Object.keys(empty).sort(), [
    "confinement", "defamation", "domestic-violence", "sexual-violence", "street-harassment", "suicide-abetment", "wages-job", "work-harassment",
  ]);
});

test("মারামারি: জখম আর অস্ত্র অনুযায়ী ধারা বদলায়", () => {
  assert.deepEqual(hit("none", "none"), { "pc-352": "main" });
  assert.deepEqual(hit("minor", "none"), { "pc-323": "main" });
  assert.deepEqual(hit("minor", "dangerous"), { "pc-324": "main" });
  assert.deepEqual(hit("grievous", "none"), { "pc-325": "main" });
  assert.deepEqual(hit("grievous", "dangerous"), { "pc-326": "main" });
});

test("মারামারি: নিশ্চিত না হলে নিশ্চিত করে কিছু বলে না", () => {
  assert.deepEqual(hit("unknown", "none"), { "pc-323": "maybe", "pc-325": "maybe" });
  assert.deepEqual(hit("unknown", "dangerous"), { "pc-324": "maybe", "pc-326": "maybe" });
});

test("হত্যাচেষ্টা, হুমকি আর দল যোগ হয়", () => {
  assert.deepEqual(hit("grievous", "dangerous", "yes", "deadly", "many"), {
    "pc-326": "main", "pc-307": "main", "pc-506-2": "main", "pc-34": "main",
  });
  assert.equal(hit("minor", "none", "yes")["pc-307"], "maybe");
});

test("মারামারি: অপশনের প্রতিটা সমাবেশে অন্তত একটা আঘাতের ধারা মেলে", () => {
  const options = (id: string) => assault.questions.find((q) => q.id === id)!.options.map((o) => o.id);
  for (const injury of options("injury")) {
    for (const weapon of options("weapon")) {
      for (const intent of options("intent")) {
        const keys = Object.keys(hit(injury, weapon, intent));
        assert.ok(keys.some((k) => /pc-3(23|24|25|26|52)/.test(k)), `${injury}/${weapon}/${intent}`);
      }
    }
  }
});

test("হয়রানি: শুধু তাকালে কোনো ধারা না", () => {
  const base = { who: ["woman"], age: ["adult"], threat: ["none"] };
  assert.deepEqual(found(harassment, { ...base, what: ["stare"] }), {});
  assert.deepEqual(found(harassment, { ...base, what: ["words"] }), { "pc-509": "main" });
  assert.deepEqual(found(harassment, { ...base, what: ["words", "follow", "touch", "block"] }), {
    "nsa-10": "main", "pc-354": "main", "pc-509": "main", "pc-341": "main",
  });
});

test("হয়রানি: ভুক্তভোগী পুরুষ বা হিজড়া হলে নারীর জন্য লেখা ধারা আসে না", () => {
  for (const who of ["man", "other"]) {
    assert.deepEqual(found(harassment, { who: [who], age: ["adult"], threat: ["none"], what: ["touch", "words"] }), { "pc-352": "main" });
  }
});

test("অচেনা উত্তর বাদ যায়, এক-উত্তরের প্রশ্নে একটাই থাকে", () => {
  assert.deepEqual(
    cleanAnswers(assault, { injury: ["minor", "grievous"], weapon: "none", intent: ["hack"], extra: ["x"], __proto__: { group: ["one"] } }),
    { injury: ["minor"], weapon: ["none"] },
  );
  assert.deepEqual(cleanAnswers(harassment, { what: ["touch", "words", "zzz"] }), { what: ["words", "touch"] });
  assert.deepEqual(cleanAnswers(assault, null), {});
  assert.equal(unanswered(assault, { injury: ["minor"], weapon: [] }).length, 5);
});

test("সড়ক দুর্ঘটনা: নতুন সড়ক আইনের ধারা আগে আসে", () => {
  const road = topicOf("road-accident");
  assert.deepEqual(matchRules(road, { harm: ["death"], fault: ["yes"], fled: ["no"] }).map((r) => [r.section, r.level]), [
    ["rta-105", "main"], ["pc-279", "main"], ["pc-304B", "maybe"],
  ]);
});

test("টাকা: শুধু ধার শোধ না করলে নিশ্চিত করে অপরাধ বলে না", () => {
  const money = topicOf("fraud-money");
  assert.deepEqual(found(money, { how: ["loan"], who: ["other"], online: ["no"], fake: ["no"] }), { "pc-420": "maybe" });
  assert.deepEqual(found(money, { how: ["wrong"], who: ["other"], online: ["yes"], fake: ["no"] }), { "pc-403": "main" });
  assert.equal(found(money, { how: ["trick"], who: ["other"], online: ["yes"], fake: ["no"] })["pc-420"], "main");
});

test("মিথ্যা মামলা: তদন্তের সময় অব্যাহতি আর জামিনের অধিকার দেখায়, আর ওয়ারেন্ট থাকলে লাল সতর্কতা", () => {
  const topic = topicOf("false-case");
  const answers = { stage: ["thana"], warrant: ["yes"], kind: ["women"], alibi: ["yes"] };
  const got = found(topic, answers);
  for (const id of ["crpc-173A", "crpc-496", "crpc-497", "const-33", "pc-211", "nsa-17"]) assert.equal(got[id], "main", id);
  assert.ok(topic.notes.some((n) => n.urgent && matches(n.when, answers)));
});

test("ধর্ষণ: নারী ও শিশুর জন্য বিশেষ আইন, পুরুষের জন্য ভুল আশ্বাস না", () => {
  const topic = topicOf("sexual-violence");
  assert.equal(found(topic, { what: ["done"], who: ["woman"], when: ["recent"] })["nsa-9"], "main");
  const man = { what: ["done"], who: ["man"], when: ["older"] };
  assert.deepEqual(found(topic, man), { "pc-377": "maybe" });
  assert.ok(topic.notes.some((n) => n.when?.who?.includes("man") && matches(n.when, man)));
});
