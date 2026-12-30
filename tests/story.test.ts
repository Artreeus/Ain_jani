import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSections, loadTopics } from "../lib/files.ts";
import { matchRules } from "../lib/rules.ts";
import { guessTopic, likely, nearSections, nextQuestion, rankTopics, readAnswers } from "../lib/story.ts";
import type { Answers } from "../lib/types.ts";

const topics = loadTopics();
const sections = loadSections();

const STORIES: [string, string | null][] = [
  ["কালকে বাজারে একজন আমাকে থাপ্পড় মারছে", "physical-assault"],
  ["রাস্তায় একটা ছেলে আমার পিছু নিয়ে বাজে কথা বলছে", "street-harassment"],
  ["amake rasta te ekta chele baje kotha bolche", "street-harassment"],
  ["এলাকার কয়েকজন দোকানে এসে চাঁদা চাইছে, না দিলে দোকান বন্ধ করে দিবে", "extortion"],
  ["আমার ছোট ভাইকে কালকে থেকে খুঁজে পাচ্ছি না", "confinement"],
  ["ora amar bhai ke tule niye gese", "confinement"],
  ["আমার স্বামী যৌতুকের জন্য প্রতিদিন মারে", "domestic-violence"],
  ["বাস থেকে নামার সময় আমার মোবাইল ছিনতাই হয়ে গেছে", "theft-robbery"],
  ["basha theke churi hoise", "theft-robbery"],
  ["বিদেশ পাঠানোর কথা বলে ৫ লাখ টাকা নিয়ে আর ফেরত দেয় না", "fraud-money"],
  ["bkash e vul kore taka chole gese", "fraud-money"],
  ["একজন আমার চেক দিয়েছিল, ব্যাংক থেকে ফেরত আসছে", "fraud-money"],
  ["ফেসবুকে আমার নামে ভুয়া আইডি খুলে ছবি ছড়াচ্ছে", "online-harassment"],
  ["amar chobi diye blackmail kortese messenger e", "online-harassment"],
  ["এলাকায় আমার নামে বদনাম রটাচ্ছে", "defamation"],
  ["চাচা আমাদের জমি দখল করে নিয়েছে", "land-house"],
  ["আমার জমির দলিল আমার ভাই আটকে রেখেছে", "land-house"],
  ["বাবাকে একটা বাস চাপা দিয়েছে, হাসপাতালে আছে", "road-accident"],
  ["আমার নামে মিথ্যা মামলা দিছে, আমি ওইদিন অফিসে ছিলাম", "false-case"],
  ["amar name mittha mamla dise", "false-case"],
  ["রাতে পুলিশ এসে আমার ভাইকে গ্রেপ্তার করে নিয়ে গেছে", "arrest"],
  ["সার্জেন্ট হেলমেট না থাকার জন্য মামলা দিয়েছে", "traffic"],
  ["traffic sergeant amar bike er kagoj rekhe dise", "traffic"],
  ["পাশের বাসার লোক আমার ভাইকে রড দিয়ে পিটাইছে", "physical-assault"],
  ["amar sathe marpit korse", "physical-assault"],
  ["একজন আমাকে ধর্ষণের চেষ্টা করেছে", "sexual-violence"],
  ["amake rape korar chesta korse", "sexual-violence"],
  ["স্বামী আমাকে না জানিয়ে আরেকটা বিয়ে করেছে", "second-marriage"],
  ["amar husband abar biye korse", "second-marriage"],
  ["গার্মেন্টসে দুই মাসের বেতন দেয় না", "wages-job"],
  ["bariwala hotath basa charte bole", "rent-house"],
  ["দালাল সৌদি পাঠাবে বলে টাকা নিয়েছে", "overseas-fraud"],
  ["পুলিশ আমার পকেটে ইয়াবা ঢুকিয়ে দিয়েছে", "drug-case"],
  ["রেস্টুরেন্টে মেয়াদ শেষ জিনিস দিয়েছে", "consumer"],
  ["আমার ছেলেরা দেখে না, মা বাবাকে খাওয়া দেয় না", "parents-neglect"],
  ["ভূমি অফিসে ঘুষ চাইছে নামজারির জন্য", "bribe-official"],
  ["হাসপাতালে ভুল চিকিৎসায় বাচ্চা মারা গেছে", "medical-negligence"],
  ["ওরা মেরে ফেলবে বলে হুমকি দিচ্ছে", "threat"],
  ["পুলিশ বাসায় তল্লাশি করতে এসেছে", "house-search"],
  ["আমার নামে চেকের মামলা হয়েছে", "cheque-accused"],
  ["কোর্ট থেকে সমন এসেছে", "summons-notice"],
  ["বিয়ের কথা বলে সম্পর্ক করে এখন অস্বীকার করছে", "marriage-promise"],
  ["পাশের বাসার লোক আমার বিড়াল মেরে ফেলেছে", "animal-harm"],
  ["থানায় মারধর করেছে, রিমান্ডে মার খেয়েছে", "custody-torture"],
  ["আমার বান্ধবীর বাল্যবিবাহ দিয়ে দিচ্ছে", "child-marriage"],
  ["nijeke bachate giye or matha fatiye disi", "self-defence"],
  ["ek number theke barbar call kore birokto kore", "phone-harass"],
  ["আজকে আবহাওয়া খুব সুন্দর, ঘুরতে যাব", null],
];

test("লেখা থেকে ঘটনা চেনা", () => {
  const wrong = STORIES.flatMap(([story, want]) => {
    const got = guessTopic(story, topics);
    return got === want ? [] : [`${story} => ${got}, চাই ${want}`];
  });
  assert.deepEqual(wrong, []);
});

/** লেখা → ঘটনা, নিশ্চিত ধারা, আর যেগুলো একেবারেই আসা উচিত না। */
const NUMBERS: [string, string, string[], string[]?][] = [
  ["কালকে বাজারে একজন আমাকে থাপ্পড় মারছে, ঠোঁট কেটে গেছে", "physical-assault", ["pc-323"], ["pc-326", "pc-324", "pc-325", "pc-147"]],
  ["রড দিয়ে পিটাইয়া আমার হাত ভেঙে দিছে", "physical-assault", ["pc-326"], ["pc-323", "pc-352"]],
  ["ora 3 jon mile amake rod diye marse, hat venge gese", "physical-assault", ["pc-326", "pc-34"], ["pc-323", "pc-147"]],
  ["চাপাতি দিয়ে কোপ দিছে, রক্ত বের হইছে", "physical-assault", ["pc-324"], ["pc-323"]],
  ["ঘুষি মেরে দাঁত ফেলে দিছে", "physical-assault", ["pc-325"], ["pc-324"]],
  ["থাপ্পড় মারছে কিন্তু রক্ত বের হয়নি, কোনো অস্ত্র ছিল না", "physical-assault", ["pc-323"], ["pc-324", "pc-326"]],
  ["১০ জন মিলে এসে আমাকে মারছে আর বলছে জানে মেরে ফেলবে", "physical-assault", ["pc-147", "pc-506-2"]],
  ["ওরা মেরে ফেলবে বলে ফোনে হুমকি দিচ্ছে", "threat", ["pc-506-2"], ["pc-506-1"]],
  ["এলাকার ছেলেরা চাঁদা চাইছে, না দিলে দোকান বন্ধ করে দিবে", "extortion", ["pc-385"], ["pc-384"]],
  ["চাঁদা না দিলে মেরে ফেলবে বলছে, আমি ৫০ হাজার টাকা দিছি", "extortion", ["pc-386"], ["pc-385"]],
  ["আমার ৮ বছরের ভাগ্নেকে তুলে নিয়ে গেছে", "confinement", ["pc-365", "nsa-7"]],
  ["বাস থেকে নামার সময় মোবাইল টান দিয়ে নিয়ে গেছে", "theft-robbery", ["pc-392"].slice(1), ["pc-380"]],
  ["রাতে ঘর থেকে মোবাইল চুরি হয়ে গেছে", "theft-robbery", ["pc-380"], ["pc-379", "pc-392"]],
  ["বাসার কাজের বুয়া সোনা চুরি করে পালাইছে", "theft-robbery", ["pc-380", "pc-381"]],
  ["স্বামী যৌতুকের জন্য প্রতিদিন মারে", "domestic-violence", ["dowry-3", "nsa-11", "dv-orders", "pc-323"], ["pc-325"]],
  ["amar shami joutuk er jonno mare", "domestic-violence", ["dowry-3", "nsa-11"]],
  ["শ্বশুরবাড়ির লোক আমাকে বাসা থেকে বের করে দিছে, খরচ দেয় না", "domestic-violence", ["dv-orders"]],
  ["স্বামী দেনমোহর দেয় না, তালাক দিছে", "divorce-dower", ["mflo-9", "mflo-7"]],
  ["একজন ধার নিয়ে টাকা ফেরত দেয় না", "fraud-money", ["pc-420"], ["pc-406", "ni-138"]],
  ["চেক দিছিল, ব্যাংক থেকে ফেরত আসছে", "fraud-money", ["ni-138"]],
  ["ভুল নাম্বারে বিকাশে টাকা চলে গেছে, ফেরত দেয় না", "fraud-money", ["pc-403"], ["pc-420"]],
  ["চাকরি দিবে বলে ২ লাখ টাকা নিয়ে ধোঁকা দিছে, ভুয়া নিয়োগপত্র দিছে", "fraud-money", ["pc-420", "pc-471"]],
  ["চাচা জমি দখল করে নিছে, গাছ কেটে নিছে", "land-house", ["pc-447", "land-7", "pc-427"]],
  ["জাল দলিল বানাইয়া আমার জমি নিছে", "land-house", ["pc-471"]],
  ["আমার গোপন ছবি ছড়িয়ে দিবে বলে টাকা চাইতেছে", "online-harassment", ["pc-385", "csa-25", "porn-8-2"], ["porn-8-3"]],
  ["amar fb id hack hoise", "online-harassment", ["csa-18"]],
  ["রাতে বারবার কল দিয়ে নোংরা কথা বলে", "phone-harass", ["tel-70", "tel-69"]],
  ["রাস্তায় একটা ছেলে আমার বোনের ওড়না ধরে টান দিছে", "street-harassment", ["nsa-10", "pc-354"]],
  ["গার্মেন্টসে তিন মাস বেতন দেয় না", "wages-job", ["lab-123", "lab-33"]],
  ["কারখানা থেকে ছাঁটাই করে দিছে, পাওনা দেয় নাই", "wages-job", ["lab-26"]],
  ["বাড়িওয়ালা তিন মাসের অগ্রিম চায়, রসিদও দেয় না", "rent-house", ["rent-10", "rent-13"]],
  ["বাড়িওয়ালা পানি বন্ধ করে দিছে, আমার ভাড়া বাকি নাই", "rent-house", ["rent-18"]],
  ["ট্রাক ধাক্কা দিয়ে পালিয়ে গেছে, বাবা মারা গেছে", "road-accident", ["rta-95"], ["pc-337"]],
  ["ভূমি অফিসে নামজারির জন্য ঘুষ চাইছে", "bribe-official", ["pc-161"]],
  ["ওজনে কম দেয় দোকানদার", "consumer", ["con-46"]],
  ["সার্জেন্ট হেলমেট না থাকার জন্য মামলা দিয়েছে, টাকা চাইছে", "traffic", ["rta-92", "pc-161"], ["rta-66"]],
  ["পুলিশ আমার ভাইকে ধরে নিয়ে গেছে, দুই দিন হয়ে গেছে", "arrest", ["crpc-61", "const-33", "crpc-54"]],
  ["আমার নামে মিথ্যা যৌতুকের মামলা দিছে, থানায় মামলা হইছে", "false-case", ["dowry-6", "crpc-173A", "pc-211"], ["nsa-17"]],
  ["ফাঁকা চেক জামানত দিছিলাম, এখন চেকের মামলা দিছে", "cheque-accused", ["ni-138", "crpc-496"]],
  ["স্বামী অনুমতি ছাড়া আবার বিয়ে করছে, কাবিন আছে", "second-marriage", ["mflo-6"], ["pc-494"]],
  ["পাশের বাসার লোক আমার কুকুরকে বিষ দিছে", "animal-harm", ["ani-11"], ["ani-6"]],
  ["মুখে এসিড মারছে", "acid-burn", ["acid-5"], ["acid-6"]],
  ["ছেলেরা ভাত দেয় না, আমরা বুড়া মা বাবা", "parents-neglect", ["par-3", "par-5"]],
  ["পাশের বাসায় রাতে জোরে গান বাজায়, মাইক বাজায়", "neighbour-nuisance", ["pc-290"]],
];
const sure = (story: string) => {
  const topic = rankTopics(story, topics)[0]?.topic;
  if (!topic) return { topic: null, fits: [] as string[], all: [] as string[], answers: {} as Answers };
  const { answers } = readAnswers(story, topic);
  const all = likely(topic, answers);
  return { topic: topic.id, fits: all.filter((l) => l.fits).map((l) => l.section), all: all.map((l) => l.section), answers };
};

test("লেখা থেকে ধারার নম্বর", () => {
  const wrong = NUMBERS.flatMap(([story, topic, want, never = []]) => {
    const got = sure(story);
    const missing = want.filter((s) => !got.fits.includes(s)), extra = never.filter((s) => got.all.includes(s));
    return got.topic === topic && !missing.length && !extra.length ? [] : [`${story}\n   ${got.topic} ${JSON.stringify(got.answers)} নেই: ${missing} | বাড়তি: ${extra}`];
  });
  assert.equal(wrong.join("\n"), "");
});

test("না জানা জিনিস আন্দাজ করে না, আর যা জিজ্ঞেস করে তাতে ধারা বদলায়", () => {
  const assault = topics.find((t) => t.id === "physical-assault")!;
  assert.deepEqual(readAnswers("আমার সাথে ঝামেলা হইছে", assault).answers, {});
  // দুই রকম কথা থাকলে ফাঁকা থাকে।
  assert.equal(readAnswers("ওদের একজন মারছে, পরে ৫ জন আসছে", assault).answers.group, undefined);
  for (const topic of topics) {
    const answers: Answers = {};
    for (let i = 0; i < 12; i++) {
      const q = nextQuestion(topic, answers);
      if (!q) break;
      answers[q.id] = [q.options[0]!.id];
    }
    assert.ok(likely(topic, answers).every((l) => l.fits), topic.id);
    // সব প্রশ্ন শেষে মূল নিয়মের সাথে হুবহু মেলে।
    const full = Object.fromEntries(topic.questions.map((q) => [q.id, answers[q.id] ?? [q.options.at(-1)!.id]]));
    assert.deepEqual(likely(topic, full).map((l) => l.section).sort(), matchRules(topic, full).map((r) => r.section).sort(), topic.id);
  }
});

test("লেখার প্রতিটা সূত্র নিজে নিজে সেই উত্তরে নিয়ে যায়", () => {
  const dead: string[] = [];
  for (const topic of topics) for (const q of topic.questions) for (const o of q.options) for (const word of o.words ?? []) {
    const text = word.replace(/^~/, "").replaceAll("+", " ").replace(/^#(\d+)-\d+$/, "বয়স $1");
    const got = readAnswers(text, topic).answers[q.id];
    if (!got?.includes(o.id)) dead.push(`${topic.id}.${q.id}.${o.id}: ${word}`);
  }
  assert.deepEqual(dead, []);
});

test("বয়স আর সময় আলাদা", () => {
  const taken = topics.find((t) => t.id === "confinement")!;
  const who = (story: string) => readAnswers(story, taken).answers.who;
  assert.deepEqual(who("আমার ১২ বছরের ছেলেকে তুলে নিছে"), ["child"]);
  assert.deepEqual(who("তার বয়স ৮, তুলে নিছে"), ["child10"]);
  assert.deepEqual(who("amar 12 bochorer vai"), ["child"]);
  assert.deepEqual(who("আমার ভাইকে নিছে, বয়স ২০"), ["man"]);
  assert.deepEqual(who("আমার ভাইকে ২ বছর ধরে খুঁজি"), ["man"]);
  assert.deepEqual(who("আমার ভাইয়ের ৫ বছরের বেতন বাকি"), ["man"]);
});

test("ঘটনা চেনা না গেলে কাছাকাছি ধারা দেখায়", () => {
  assert.equal(guessTopic("থানায় মামলা নেয় না", topics), null);
  assert.equal(nearSections("থানায় মামলা নেয় না", sections, (s) => s)[0]?.id, "crpc-154");
  assert.deepEqual(nearSections("আমি তুমি সে", sections, (s) => s), []);
});
