import assert from "node:assert/strict";
import { test } from "node:test";
import { loadPapers, loadSections, loadTerms } from "../lib/files.ts";
import { readPaper, weigh } from "../lib/paper.ts";
import { CRIMES, isMore, nextCrime, type Crime } from "../lib/saja.ts";
import { place } from "../lib/punish.ts";

const sections = loadSections();
const papers = loadPapers();
const terms = loadTerms();
const read = (text: string) => readPaper(text, sections, papers, terms);
/** "দণ্ডবিধি" ছাড়া অন্য আইন হলে নামের শুরুটা সাথে */
const cites = (text: string) => read(text).cited.map((c) => (c.law.startsWith("দণ্ডবিধি") ? c.label : `${c.law.split(/[ ,]/)[0]} ${c.label}`));
const ids = (text: string) => read(text).cited.flatMap((c) => c.sections.map((s) => s.id));

test("কাগজ: এজাহার থেকে শুধু ধারাগুলো, মামলা নম্বর বা তারিখ না", () => {
  const text = "প্রাথমিক তথ্য বিবরণী। থানা: সাভার, মামলা নং- ১৫(৩)২৬, তারিখ ১২/০৩/২০২৬ ইং। ধারা: ১৪৩/৩২৩/৩২৫/৩০৭/৫০৬(২)/৩৪ পেনাল কোড ১৮৬০। বয়স ৩৫ বছর, টাকা ৫০,০০০/- নিয়ে যায়, রাত ১০.৩০ ঘটিকায়। মোবাইল ০১৭১২৩৪৫৬৭৮।";
  const got = read(text);
  assert.deepEqual(got.cited.map((c) => c.label), ["১৪৩", "৩২৩", "৩২৫", "৩০৭", "৫০৬(২)", "৩৪"]);
  assert.ok(got.cited.every((c) => c.status === "found"));
  assert.equal(got.assumed, false);
  assert.equal(got.kind?.id, "paper-fir");
  assert.deepEqual(got.dates, ["2026-03-12"]);
  // দাগ দেওয়ার পরেও লেখা হুবহু এক।
  assert.equal(got.parts.map((p) => p.text).join(""), text.normalize("NFC"));
});

test("কাগজ: শুধু নম্বর লিখলেও চলে, ইংরেজি অঙ্কেও", () => {
  for (const text of ["৩২৩/৩২৫/৩৪", "323/325/34", "323, 325, 34", "৩২৩ ৩২৫ ও ৩৪"]) assert.deepEqual(cites(text), ["৩২৩", "৩২৫", "৩৪"], text);
  assert.equal(read("323/325/34").assumed, true);
  assert.deepEqual(ids("৫০৬"), ["pc-506-1", "pc-506-2"]);
  assert.deepEqual(ids("৫০৬(২)"), ["pc-506-2"]);
});

test("কাগজ: নম্বর নিজের আইনের সাথেই থাকে", () => {
  assert.deepEqual(cites("ধারা- ৯(১)/৩০ নারী ও শিশু নির্যাতন দমন আইন ২০০০ (সংশোধনী/০৩) তৎসহ ৩২৩ দণ্ডবিধি"), ["নারী ৯(১)", "নারী ৩০", "৩২৩"]);
  assert.deepEqual(cites("দণ্ডবিধির ৩২৩ ধারা ও নারী ও শিশু নির্যাতন দমন আইনের ১১(গ) ধারা"), ["৩২৩", "নারী ১১(গ)"]);
  assert.deepEqual(ids("১৮৭৮ সালের অস্ত্র আইনের ১৯এ/১৯(এফ) ধারা"), ["arms-19A", "arms-19"]);
  assert.deepEqual(ids("১৯৭৪ সালের বিশেষ ক্ষমতা আইনের ১৫(৩)/২৫-ডি ধারা"), ["spa-15", "spa-25D"]);
  assert.deepEqual(ids("CrPC এর ৫৪ ধারায় আটক"), ["crpc-54"]);
  assert.deepEqual(ids("u/s 304B/109 of the Penal Code"), ["pc-304B", "pc-109"]);
  assert.deepEqual(ids("৩০৪(খ) ধারা পেনাল কোড"), ["pc-304B"]);
  assert.deepEqual(ids("এন.আই. এ্যাক্ট ১৮৮১ এর ১৩৮ ধারা মোতাবেক"), ["ni-138"]);
});

test("কাগজ: অচেনা আইনের নম্বর দণ্ডবিধির বলে চালানো হয় না", () => {
  for (const text of ["সন্ত্রাস বিরোধী আইন, ২০০৯ এর ৬(২)/৮/৯ ধারা", "বন আইন ১৯২৭ এর ২৬ ধারা", "ডিজিটাল নিরাপত্তা আইন ২০১৮ এর ২৫/২৯ ধারা"]) {
    const got = read(text);
    assert.ok(got.cited.length > 0 && got.cited.every((c) => c.status === "missing" && !c.law.startsWith("দণ্ডবিধি")), text);
  }
  assert.equal(read("ডিজিটাল নিরাপত্তা আইন ২০১৮ এর ২৫ ধারা").oldCyber, true);
  // সারণির ক্রমিক ধারা না।
  assert.deepEqual(cites("মাদকদ্রব্য নিয়ন্ত্রণ আইন, ২০১৮ এর ৩৬(১) সারণির ১০(ক) ধারায় মামলা"), ["মাদকদ্রব্য ৩৬(১)"]);
  // উপধারাটা আলাদা করে না থাকলে সেটাই ঠিক ধারা বলে দেখানো হয় না।
  assert.equal(read("নারী ও শিশু নির্যাতন দমন আইনের ৯(৩) ধারা").cited[0]!.status, "part");
});

test("কাগজ: সাধারণ লেখার সংখ্যা ধারা না", () => {
  for (const text of ["পাশের বাসার ৩ জন এসে আমার ২ টা দাঁত ভেঙে দিছে ৫/৬ দিন আগে", "বাসা নং ৩২৩, রোড ৩৪, টাকা ৪২০", "সমন্বয় সভায় ৩২৫ জন এসেছিল"]) {
    assert.deepEqual(cites(text), [], text);
    assert.equal(read(text).kind, null, text);
  }
});

test("কাগজ: প্রতিটা ধরন আর কঠিন কথা নিজের শব্দে চেনা যায়", () => {
  for (const paper of papers) {
    for (const word of paper.words) assert.equal(read(`${word} দেখুন`).kind?.id, paper.id, word);
  }
  for (const term of terms) for (const word of term.words) assert.ok(read(`${word} দেখুন`).terms.some((t) => t.id === term.id), word);
  assert.equal(read("সমন। আপনাকে আগামী ১৫/০১/২০২৭ তারিখ সকাল ১০ ঘটিকায় হাজির হইতে নির্দেশ দেওয়া হইল। না আসিলে গ্রেফতারি পরোয়ানা হইবে।").kind?.id, "paper-summons");
});

test("কাগজ: সবচেয়ে বড় সাজা আর জামিন", () => {
  const all = weigh(read("৩২৩/৩২৫/৩০৭/৩৪").cited);
  assert.equal(all.heaviest?.id, "pc-307");
  assert.ok(all.court.includes("৩২৫") && all.court.includes("৩০৭"));
  assert.deepEqual(all.allowed, ["৩২৩"]);
  assert.deepEqual(all.unknown, []);
  // জানা না থাকলে "সব জামিনযোগ্য" বলা যাবে না।
  assert.deepEqual(weigh(read("৩২৩ ধারা দণ্ডবিধি, বন আইন ১৯২৭ এর ২৬ ধারা").cited).unknown, ["২৬"]);
});

test("কার সাজা বেশি: প্রতিটা অপরাধ আসল, আর সমান সাজার দুইটা পাশাপাশি আসে না", () => {
  const crimes = CRIMES.map((id) => {
    const s = sections.find((x) => x.id === id);
    assert.ok(s?.max !== undefined && s.punishment, id);
    return { id, number: s.number, law: s.law, title: s.title, punishment: s.punishment, max: s.max } as Crime;
  });
  assert.equal(new Set(CRIMES).size, CRIMES.length);
  assert.notEqual(place(crimes[0]!.max), place(crimes[1]!.max));
  for (const now of crimes) {
    for (const r of [0, 0.5, 0.999]) {
      const next = nextCrime(crimes, now, new Set([now.id]), () => r)!;
      assert.notEqual(isMore(next, now), isMore(now, next), `${now.id} ${next.id}`);
    }
  }
});
