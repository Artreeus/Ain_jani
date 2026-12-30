import type { Answers, Topic } from "./types.ts";

export type LetterKind =
  | "gd" | "complaint" | "lost" | "online" | "sp"
  | "money" | "cheque" | "consumer" | "manpower" | "village"
  | "rent" | "mediation" | "childmarriage"
  | "wage" | "harass" | "bribe" | "rti" | "doctor";
export const PLACES = ["থানা ও পুলিশ", "টাকা আর কেনাকাটা", "ঘর আর পরিবার", "কাজ, অফিস আর সেবা"] as const;
export type LetterFields = Record<string, string>;
export type Field = { key: string; label: string; long?: boolean; type?: string; hint?: string };
/** key থাকলে সেটা একটা ঘর থেকে আসা; চাপলে ওই ঘরে যাওয়া যায় */
export type Part = { text: string; state: "fixed" | "filled" | "blank"; key?: string };

const BLANK = "....................";

type Fill = { f: (key: string) => string; has: (key: string) => boolean };
type Letter = {
  id: LetterKind;
  label: string;
  hint: string;
  where: (typeof PLACES)[number];
  what: Field[];
  who: Field[];
  to: (x: Fill) => string[];
  subject: string;
  body: (x: Fill) => string[];
  /** পাঠানোর সময় যা মনে রাখতে হবে */
  send: string[];
};

const ME: Field[] = [
  { key: "name", label: "আপনার নাম" },
  { key: "guardian", label: "পিতা বা স্বামীর নাম" },
  { key: "address", label: "ঠিকানা" },
  { key: "phone", label: "মোবাইল নম্বর", type: "tel" },
];
const THANA: Field[] = [...ME, { key: "thana", label: "কোন থানা" }, { key: "district", label: "জেলা" }];
const toThana: Letter["to"] = ({ f }) => ["ভারপ্রাপ্ত কর্মকর্তা", `${f("thana")} থানা, ${f("district")}`];
const me = ({ f }: Fill) => `আমি ${f("name")}, পিতা/স্বামী: ${f("guardian")}, ঠিকানা: ${f("address")}, মোবাইল: ${f("phone")}।`;
const when = ({ f, has }: Fill) => `${f("date")} তারিখে${has("time") ? `, ${f("time")}` : ""}, ${f("place")}`;
const extra = ({ f, has }: Fill, label: string, key: string) => (has(key) ? [`${label}: ${f(key)}`] : []);

const EVENT: Field[] = [
  { key: "date", label: "কোন তারিখে" },
  { key: "time", label: "কয়টায়" },
  { key: "place", label: "কোথায়" },
  { key: "story", label: "কী হয়েছে", long: true, hint: "আগে যা হয়েছে আগে লিখুন। যা নিজে দেখেছেন শুধু তাই।" },
  { key: "accused", label: "কে করেছে", hint: "নাম না জানলে চেহারা, বয়স বা পোশাক।" },
  { key: "witness", label: "কে দেখেছে" },
  { key: "items", label: "কী ক্ষতি হয়েছে বা কী খোয়া গেছে" },
];
const THANA_SEND = [
  "দুই কপি নিন। এক কপিতে জিডি নম্বর, তারিখ, সিল আর অফিসারের সই নিয়ে নিজের কাছে রাখুন।",
  "জিডি করতে টাকা লাগে না। ধারার নম্বরও লিখতে হয় না, সেটা পুলিশ ঠিক করে।",
  "যা সত্যি শুধু তাই লিখুন। জেনেশুনে মিথ্যা তথ্য দিলে আপনার নিজের শাস্তি হতে পারে।",
];
const POST_SEND = ["রেজিস্ট্রি ডাকে প্রাপ্তিস্বীকারসহ পাঠান, রসিদটা যত্ন করে রাখুন।", "নিজের কাছে এক কপি রাখুন। হাতে দিলে কপিতে \"বুঝে পেলাম\" লিখিয়ে সই নিন।"];

export const LETTERS: Letter[] = [
  {
    id: "gd", label: "জিডি", hint: "হুমকি, হয়রানি বা ভয়ের কথা লিখিত রাখতে। এতে সাথে সাথে মামলা শুরু হয় না।", where: "থানা ও পুলিশ",
    what: EVENT, who: THANA, to: toThana, subject: "সাধারণ ডায়েরি (জিডি) করার আবেদন", send: THANA_SEND,
    body: (x) => [
      `${me(x)} থানায় হাজির হয়ে জানাচ্ছি যে,`, `${when(x)} এলাকায় নিচের ঘটনাটি ঘটেছে:`, "", x.f("story"), "",
      ...extra(x, "যার কথা বলছি", "accused"), ...extra(x, "সাক্ষী", "witness"), ...extra(x, "ক্ষতি বা খোয়া যাওয়া জিনিস", "items"), "",
      "অতএব, বিষয়টি সাধারণ ডায়েরিভুক্ত করে প্রয়োজনীয় ব্যবস্থা নেওয়ার অনুরোধ করছি।",
    ],
  },
  {
    id: "complaint", label: "মামলার অভিযোগ", hint: "অপরাধ হয়ে গেছে আর আপনি বিচার চান।", where: "থানা ও পুলিশ",
    what: EVENT, who: THANA, to: toThana, subject: "মামলা নেওয়ার জন্য লিখিত অভিযোগ", send: THANA_SEND,
    body: (x) => [
      `${me(x)} থানায় হাজির হয়ে জানাচ্ছি যে,`, `${when(x)} এলাকায় নিচের ঘটনাটি ঘটেছে:`, "", x.f("story"), "",
      `যার বিরুদ্ধে অভিযোগ: ${x.f("accused")}`, ...extra(x, "সাক্ষী", "witness"), ...extra(x, "ক্ষতি বা খোয়া যাওয়া জিনিস", "items"), "",
      "অতএব, আমার অভিযোগটি মামলা হিসেবে গ্রহণ করে আইনানুগ ব্যবস্থা নেওয়ার অনুরোধ করছি।",
    ],
  },
  {
    id: "lost", label: "হারানোর জিডি", hint: "ফোন, পরিচয়পত্র বা কাগজ হারিয়ে গেলে।", where: "থানা ও পুলিশ",
    what: [
      { key: "date", label: "কোন তারিখে" },
      { key: "place", label: "কোথা থেকে", hint: "যেমন: মিরপুর ১০ বাসস্ট্যান্ড" },
      { key: "items", label: "কী কী হারিয়েছে", long: true, hint: "রং, মডেল, IMEI বা নম্বর লিখুন।" },
      { key: "story", label: "আর কিছু বলার থাকলে", long: true },
    ],
    who: THANA, to: toThana, subject: "জিনিস হারানোর সাধারণ ডায়েরি (জিডি) করার আবেদন", send: THANA_SEND,
    body: (x) => [
      `${me(x)} থানায় হাজির হয়ে জানাচ্ছি যে,`, `${when(x)} থেকে আমার নিচের জিনিস হারিয়ে গেছে:`, "", x.f("items"), "",
      ...(x.has("story") ? [x.f("story"), ""] : []),
      "অতএব, বিষয়টি সাধারণ ডায়েরিভুক্ত করে প্রয়োজনীয় ব্যবস্থা নেওয়ার অনুরোধ করছি।",
    ],
  },
  {
    id: "consumer", label: "ভোক্তা অধিকারে অভিযোগ", hint: "বেশি দাম, ভেজাল, ওজনে কম, বা টাকা নিয়ে পণ্য দেয়নি।", where: "টাকা আর কেনাকাটা",
    what: [
      { key: "shop", label: "দোকান বা কোম্পানির নাম" },
      { key: "shopAddress", label: "দোকানের ঠিকানা বা পেজের লিংক" },
      { key: "date", label: "কোন তারিখে কিনেছেন" },
      { key: "items", label: "কী কিনেছেন, কত দাম", hint: "যেমন: ১ লিটার তেল, গায়ে লেখা ১৮০ টাকা, নিয়েছে ২১০ টাকা" },
      { key: "story", label: "কী হয়েছে", long: true },
      { key: "proof", label: "কী প্রমাণ দিচ্ছেন", hint: "রসিদ, ছবি, অর্ডারের স্ক্রিনশট" },
    ],
    who: ME,
    to: () => ["মহাপরিচালক", "জাতীয় ভোক্তা-অধিকার সংরক্ষণ অধিদপ্তর"], subject: "ভোক্তা-অধিকার লঙ্ঘনের অভিযোগ",
    send: ["কেনার বা ঠকার ৩০ দিনের মধ্যে জমা দিন।", "রসিদ বা স্ক্রিনশটের কপি সাথে দিন, আসলটা নিজের কাছে রাখুন।", "জেলা অফিসে হাতে দেওয়া যায়, অধিদপ্তরের সাইট dncrp.com থেকেও করা যায়। নিয়ম জানতে ১৬১২১।"],
    body: (x) => [
      `${me(x)} জানাচ্ছি যে, ${x.f("date")} তারিখে আমি নিচের প্রতিষ্ঠান থেকে পণ্য বা সেবা কিনে ক্ষতিগ্রস্ত হয়েছি।`, "",
      `প্রতিষ্ঠান: ${x.f("shop")}`, `ঠিকানা: ${x.f("shopAddress")}`, `পণ্য ও দাম: ${x.f("items")}`, "", x.f("story"), "",
      `সংযুক্ত প্রমাণ: ${x.f("proof")}`, "",
      "অতএব, ভোক্তা-অধিকার সংরক্ষণ আইন, ২০০৯ অনুযায়ী ব্যবস্থা নেওয়ার, আর প্রমাণ হলে ৭৬ ধারা অনুযায়ী আমার প্রাপ্য অংশ দেওয়ার অনুরোধ করছি।",
    ],
  },
  {
    id: "wage", label: "বকেয়া মজুরির দাবি", hint: "মালিককে লিখিত অভিযোগ। শ্রম আদালতে যাওয়ার আগে এটা লাগে।", where: "কাজ, অফিস আর সেবা",
    what: [
      { key: "company", label: "প্রতিষ্ঠানের নাম" },
      { key: "companyAddress", label: "প্রতিষ্ঠানের ঠিকানা" },
      { key: "post", label: "আপনার পদ আর কার্ড নম্বর" },
      { key: "period", label: "কোন সময়ের মজুরি বাকি", hint: "যেমন: অক্টোবর ও নভেম্বর ২০২৬" },
      { key: "amount", label: "কত টাকা" },
      { key: "story", label: "আর যা বলার আছে", long: true, hint: "ওভারটাইম, ছাঁটাই বা অন্য পাওনা।" },
    ],
    who: ME,
    to: ({ f }) => ["মালিক বা ব্যবস্থাপক", f("company"), f("companyAddress")], subject: "শ্রম আইনের ৩৩ ধারায় অভিযোগ: বকেয়া পাওনা পরিশোধ",
    send: ["অভিযোগের কারণ জানার ৩০ দিনের মধ্যে মালিকের হাতে পৌঁছাতে হবে।", ...POST_SEND, "মালিক ৩০ দিনেও না মেটালে তার পরের ৩০ দিনের মধ্যে শ্রম আদালত।"],
    body: (x) => [
      `${me(x)} আমি আপনার প্রতিষ্ঠানে ${x.f("post")} হিসেবে কাজ করি বা করতাম।`, "",
      `আমার ${x.f("period")} সময়ের মোট ${x.f("amount")} টাকা এখনো পরিশোধ করা হয়নি।`, ...(x.has("story") ? ["", x.f("story")] : []), "",
      "বাংলাদেশ শ্রম আইন, ২০০৬ অনুযায়ী আমার সব পাওনা দ্রুত পরিশোধ করে লিখিতভাবে জানানোর অনুরোধ করছি। নইলে আমি শ্রম আদালতে যেতে বাধ্য হব।",
    ],
  },
  {
    id: "rent", label: "বাড়িওয়ালাকে চিঠি", hint: "হঠাৎ নামিয়ে দেওয়া, অগ্রিম ফেরত, রসিদ বা ভাড়া বাড়ানো নিয়ে।", where: "ঘর আর পরিবার",
    what: [
      { key: "owner", label: "বাড়িওয়ালার নাম" },
      { key: "house", label: "ভাড়া বাসার ঠিকানা" },
      { key: "since", label: "কবে থেকে থাকেন" },
      { key: "rent", label: "মাসে কত ভাড়া" },
      { key: "advance", label: "কত অগ্রিম দেওয়া আছে" },
      { key: "story", label: "কী নিয়ে আপত্তি, কী চান", long: true },
    ],
    who: ME,
    to: ({ f }) => [f("owner"), f("house")], subject: "বাড়ি ভাড়া নিয়ে লিখিত আপত্তি", send: [...POST_SEND, "ভাড়া দেওয়া বন্ধ করবেন না। না নিলে ডাকে মানি অর্ডার করুন।"],
    body: (x) => [
      `${me(x)} আমি ${x.f("since")} থেকে আপনার ওপরের ঠিকানায় ভাড়া আছি।`,
      `মাসিক ভাড়া: ${x.f("rent")} টাকা`, `জমা দেওয়া অগ্রিম: ${x.f("advance")} টাকা`, "", x.f("story"), "",
      "বাড়ি ভাড়া নিয়ন্ত্রণ আইন, ১৯৯১ মেনে বিষয়টি মেটানোর অনুরোধ করছি। নইলে আমি ভাড়া নিয়ন্ত্রকের কাছে লিখিত অভিযোগ করতে বাধ্য হব।",
    ],
  },
  {
    id: "cheque", label: "চেক ফেরতের নোটিশ", hint: "অ্যাকাউন্টে টাকা নেই বলে চেক ফেরত এলে, মামলার আগে।", where: "টাকা আর কেনাকাটা",
    what: [
      { key: "drawer", label: "যে চেক দিয়েছে তার নাম" },
      { key: "drawerAddress", label: "তার ঠিকানা" },
      { key: "chequeNo", label: "চেক নম্বর" },
      { key: "bank", label: "ব্যাংক ও শাখা" },
      { key: "chequeDate", label: "চেকে লেখা তারিখ" },
      { key: "amount", label: "কত টাকা" },
      { key: "bounce", label: "কবে ফেরত এসেছে" },
      { key: "reason", label: "ব্যাংক কী কারণ লিখেছে", hint: "যেমন: অপর্যাপ্ত তহবিল" },
    ],
    who: ME,
    to: ({ f }) => [f("drawer"), f("drawerAddress")], subject: "হস্তান্তরযোগ্য দলিল আইনের ১৩৮ ধারায় চেকের টাকা পরিশোধের নোটিশ",
    send: ["চেক ফেরত আসার খবর পাওয়ার ৩০ দিনের মধ্যে পাঠাতে হবে।", ...POST_SEND, "একটা ভুলেই মামলা দুর্বল হয়। পারলে উকিলকে দেখিয়ে পাঠান, টাকা না থাকলে ১৬৬৯৯।"],
    body: (x) => [
      me(x), "", `আপনি আমাকে ${x.f("chequeDate")} তারিখের ${x.f("chequeNo")} নম্বর চেক দিয়েছিলেন। ব্যাংক: ${x.f("bank")}। টাকার পরিমাণ: ${x.f("amount")}।`,
      `চেকটি ব্যাংকে জমা দিলে ${x.f("bounce")} তারিখে "${x.f("reason")}" কারণে ফেরত আসে।`, "",
      "এই নোটিশ পাওয়ার ৩০ দিনের মধ্যে চেকের পুরো টাকা আমাকে পরিশোধ করুন। না করলে আমি আইন অনুযায়ী মামলা করতে বাধ্য হব।",
    ],
  },
  {
    id: "online", label: "অনলাইন হয়রানির অভিযোগ", hint: "ছবি বা ভিডিও ছড়ানো, ভুয়া আইডি, হ্যাক, ব্ল্যাকমেইল।", where: "থানা ও পুলিশ",
    what: [
      { key: "date", label: "কবে দেখেছেন বা পেয়েছেন" },
      { key: "link", label: "কোন অ্যাপ, আইডি বা লিংক", hint: "আইডির নামের সাথে লিংকটাও দিন, নাম বদলে ফেলা যায়।" },
      { key: "story", label: "কী হয়েছে", long: true, hint: "হুমকি বা মেসেজ থাকলে কথাটা হুবহু লিখুন।" },
      { key: "accused", label: "কাকে সন্দেহ করেন", hint: "না জানলে ফাঁকা রাখুন।" },
      { key: "proof", label: "কী প্রমাণ দিচ্ছেন", hint: "স্ক্রিনশট, লিংক, কল বা টাকা পাঠানোর রেকর্ড" },
    ],
    who: THANA, to: toThana, subject: "অনলাইনে হয়রানির লিখিত অভিযোগ",
    send: [
      "ব্লক বা রিপোর্ট করার আগে স্ক্রিনশট নিন, যাতে তারিখ, নাম আর লিংক দেখা যায়।",
      "নারীদের জন্য পুলিশের ২৪ ঘণ্টার সাইবার হেল্পলাইন ০১৩২০-০০২০০১।",
      "থানা না নিলে হলফনামা দিয়ে সরাসরি সাইবার ট্রাইব্যুনালে যাওয়া যায়। এতে উকিল লাগবে, টাকা না থাকলে ১৬৬৯৯।",
      THANA_SEND[0]!,
    ],
    body: (x) => [
      `${me(x)} থানায় হাজির হয়ে জানাচ্ছি যে, ${x.f("date")} তারিখে অনলাইনে আমার সাথে নিচের ঘটনাটি ঘটেছে:`, "", x.f("story"), "",
      `যে আইডি, পেজ বা লিংক থেকে: ${x.f("link")}`, ...extra(x, "যাকে সন্দেহ করি", "accused"), `সংযুক্ত প্রমাণ: ${x.f("proof")}`, "",
      "অতএব, আমার অভিযোগটি গ্রহণ করে আইনানুগ ব্যবস্থা নেওয়ার, আর লেখা বা ছবিগুলো সরানোর ব্যবস্থা করার অনুরোধ করছি।",
    ],
  },
  {
    id: "sp", label: "এসপিকে আবেদন", hint: "থানা নেয়নি, তদন্ত এগোয় না, বা অভিযোগটাই পুলিশের বিরুদ্ধে।", where: "থানা ও পুলিশ",
    what: [
      { key: "date", label: "ঘটনা কোন তারিখে" },
      { key: "place", label: "কোথায়" },
      { key: "story", label: "কী হয়েছে", long: true, hint: "আগে যা হয়েছে আগে লিখুন।" },
      { key: "accused", label: "কার বিরুদ্ধে অভিযোগ" },
      { key: "went", label: "থানায় গিয়ে থাকলে: কবে, কী বলেছে", hint: "জিডি বা মামলা নম্বর থাকলে সেটাও।" },
      { key: "thana", label: "এলাকাটা কোন থানার" },
      { key: "district", label: "জেলা", hint: "মহানগর হলে লেখার সময় পুলিশ সুপারের জায়গায় পুলিশ কমিশনার হবে।" },
    ],
    who: ME, to: ({ f }) => ["পুলিশ সুপার", f("district")], subject: "অভিযোগের বিষয়ে ব্যবস্থা নেওয়ার আবেদন",
    send: [
      ...POST_SEND,
      "এতেও কাজ না হলে ম্যাজিস্ট্রেট আদালতে সরাসরি অভিযোগ করা যায় (ফৌজদারি কার্যবিধির ২০০ ধারা)। উকিলের টাকা না থাকলে ১৬৬৯৯।",
    ],
    body: (x) => [
      `${me(x)} জানাচ্ছি যে, ${x.f("date")} তারিখে, ${x.f("place")} এলাকায় (থানা: ${x.f("thana")}) নিচের ঘটনাটি ঘটেছে:`, "", x.f("story"), "",
      `যার বিরুদ্ধে অভিযোগ: ${x.f("accused")}`, ...extra(x, "থানায় যা হয়েছে", "went"), "",
      "অতএব, বিষয়টি দেখে আমার অভিযোগ গ্রহণ ও তদন্তের নির্দেশ দেওয়ার অনুরোধ করছি।",
    ],
  },
  {
    id: "money", label: "পাওনা টাকার চিঠি", hint: "ধার বা জমা দেওয়া টাকা ফেরত চেয়ে, মামলার আগে।", where: "টাকা আর কেনাকাটা",
    what: [
      { key: "debtor", label: "যার কাছে পাওনা তার নাম" },
      { key: "debtorAddress", label: "তার ঠিকানা" },
      { key: "amount", label: "কত টাকা" },
      { key: "date", label: "কবে দিয়েছেন" },
      { key: "how", label: "কীভাবে দিয়েছেন", hint: "নগদ, বিকাশ বা ব্যাংকে। কেউ সামনে থাকলে তার নামও।" },
      { key: "story", label: "কী কথা ছিল, এখন কী বলছে", long: true },
      { key: "until", label: "কত তারিখের মধ্যে ফেরত চান" },
    ],
    who: ME, to: ({ f }) => [f("debtor"), f("debtorAddress")], subject: "পাওনা টাকা ফেরত দেওয়ার অনুরোধ",
    send: [...POST_SEND, "হুমকি বা গালি লিখবেন না, এই চিঠি পরে আপনার নিজের প্রমাণ।", "৩ লাখ টাকা পর্যন্ত হলে ইউনিয়ন পরিষদের গ্রাম আদালতেও যাওয়া যায়।"],
    body: (x) => [
      me(x), "", `আপনি ${x.f("date")} তারিখে আমার কাছ থেকে ${x.f("amount")} টাকা নিয়েছিলেন। টাকা দেওয়া হয়েছে যেভাবে: ${x.f("how")}।`, "", x.f("story"), "",
      `${x.f("until")} তারিখের মধ্যে পুরো টাকা ফেরত দেওয়ার অনুরোধ করছি। নইলে আমি আইনের সাহায্য নিতে বাধ্য হব।`,
    ],
  },
  {
    id: "manpower", label: "বিদেশে পাঠানোর প্রতারণা", hint: "এজেন্সি বা দালাল টাকা নিয়ে পাঠায়নি, বা কথার সাথে কাজ মেলেনি।", where: "টাকা আর কেনাকাটা",
    what: [
      { key: "agency", label: "এজেন্সি বা দালালের নাম", hint: "লাইসেন্স নম্বর জানলে সেটাও।" },
      { key: "agencyAddress", label: "তাদের ঠিকানা আর ফোন" },
      { key: "country", label: "কোন দেশে, কী কাজের কথা ছিল" },
      { key: "amount", label: "মোট কত টাকা দিয়েছেন" },
      { key: "how", label: "কবে, কীভাবে দিয়েছেন" },
      { key: "story", label: "কী হয়েছে", long: true },
      { key: "proof", label: "কী প্রমাণ দিচ্ছেন", hint: "রসিদ, ভিসা বা চুক্তির কপি, মেসেজ" },
    ],
    who: [...ME, { key: "passport", label: "পাসপোর্ট নম্বর", hint: "চাইলে প্রিন্ট করার পর হাতে লিখুন।" }, { key: "district", label: "জেলা" }],
    to: ({ f }) => ["জেলা কর্মসংস্থান ও জনশক্তি অফিস", f("district")], subject: "বিদেশে পাঠানোর নামে প্রতারণার অভিযোগ ও টাকা ফেরতের আবেদন",
    send: ["রসিদ, ভিসা আর চুক্তির কপি দিন, আসলগুলো নিজের কাছে রাখুন।", "এই অভিযোগ অনলাইনেও দেওয়া যায়, নিয়মটা অফিসে জেনে নিন।", "দালাল হলে থানায়ও প্রতারণার অভিযোগ করুন।", POST_SEND[1]!],
    body: (x) => [
      `${me(x)} পাসপোর্ট নম্বর: ${x.f("passport")}।`, "",
      `আমাকে ${x.f("country")} কাজে পাঠানোর কথা বলে নিচের এজেন্সি বা ব্যক্তি মোট ${x.f("amount")} টাকা নিয়েছে।`,
      `নাম: ${x.f("agency")}`, `ঠিকানা ও ফোন: ${x.f("agencyAddress")}`, `টাকা দেওয়া হয়েছে: ${x.f("how")}`, "", x.f("story"), "",
      `সংযুক্ত প্রমাণ: ${x.f("proof")}`, "", "অতএব, বিষয়টি তদন্ত করে আমার টাকা ফেরত আর আইনানুগ ব্যবস্থা নেওয়ার অনুরোধ করছি।",
    ],
  },
  {
    id: "village", label: "গ্রাম আদালতে আবেদন", hint: "৩ লাখ টাকা পর্যন্ত ছোট বিরোধ: মারামারি, পাওনা, ফসল বা গরু-ছাগলের ক্ষতি।", where: "টাকা আর কেনাকাটা",
    what: [
      { key: "union", label: "কোন ইউনিয়ন পরিষদ", hint: "যে ইউনিয়নে ঘটনা ঘটেছে।" },
      { key: "upazila", label: "উপজেলা আর জেলা" },
      { key: "accused", label: "যার বিরুদ্ধে, তার নাম" },
      { key: "accusedAddress", label: "তার ঠিকানা" },
      { key: "date", label: "কোন তারিখে" },
      { key: "story", label: "কী হয়েছে", long: true },
      { key: "amount", label: "কত টাকার ক্ষতি বা দাবি" },
      { key: "want", label: "কী চান", hint: "যেমন: চিকিৎসার খরচ, টাকা ফেরত, জমির দখল" },
      { key: "witness", label: "সাক্ষী কারা" },
    ],
    who: ME, to: ({ f }) => ["চেয়ারম্যান", `${f("union")} ইউনিয়ন পরিষদ`, f("upazila")], subject: "গ্রাম আদালতে বিচারের আবেদন",
    send: ["নিজে সই করে জমা দিন আর রসিদ নিন। কত ফি লাগবে পরিষদেই জেনে নিন।", "দেরি করবেন না: মারামারি বা চুরিতে ৩০ দিন, বেশির ভাগ টাকা বা জমির বিষয়ে ৬০ দিন।", "উকিল লাগে না। গ্রাম আদালত জেল দিতে পারে না, শুধু ক্ষতিপূরণ।"],
    body: (x) => [
      me(x), "", `যার বিরুদ্ধে আবেদন: ${x.f("accused")}, ঠিকানা: ${x.f("accusedAddress")}।`, `ঘটনা: ${x.f("date")} তারিখে, ${x.f("union")} ইউনিয়নে।`, "", x.f("story"), "",
      `ক্ষতি বা দাবির পরিমাণ: ${x.f("amount")} টাকা`, `যা চাই: ${x.f("want")}`, ...extra(x, "সাক্ষী", "witness"), "",
      "অতএব, গ্রাম আদালত গঠন করে বিষয়টির বিচার করার অনুরোধ করছি।",
    ],
  },
  {
    id: "mediation", label: "লিগ্যাল এইডে আবেদন", hint: "দেনমোহর, খরচ, সন্তান, ভাগ বা ভাড়ার বিরোধ বিনা খরচে মেটাতে।", where: "ঘর আর পরিবার",
    what: [
      { key: "other", label: "অন্য পক্ষের নাম" },
      { key: "otherAddress", label: "তার ঠিকানা আর ফোন", hint: "এই ঠিকানাতেই ডাক যাবে।" },
      { key: "story", label: "কী নিয়ে বিরোধ", long: true },
      { key: "want", label: "কী হলে মিটে যাবে", hint: "যেমন: মাসে ৮ হাজার টাকা খরচ, দেনমোহরের বাকি টাকা" },
      { key: "income", label: "আপনার মাসে আয় কত", hint: "সরকারি খরচে উকিল চাইলে লিখুন।" },
    ],
    who: [...ME, { key: "district", label: "জেলা" }], to: ({ f }) => ["জেলা লিগ্যাল এইড অফিসার", f("district")], subject: "বিরোধ মীমাংসা ও আইনি সহায়তার আবেদন",
    send: ["কোনো খরচ লাগে না। অফিস কোথায়, ১৬৬৯৯ নম্বরে জেনে নিন।", "অফিসের নিজের ফরম থাকলে এই লেখা দেখে ভরে নিন।", "মীমাংসা না হলে প্রতিবেদন চেয়ে নিন, মামলা করতে লাগবে।", "মারধর চলতে থাকলে আগে ৯৯৯ বা ১০৯।"],
    body: (x) => [
      me(x), "", `অন্য পক্ষ: ${x.f("other")}, ঠিকানা ও ফোন: ${x.f("otherAddress")}।`, "", x.f("story"), "", `আমি যে সমাধান চাই: ${x.f("want")}`,
      ...(x.has("income") ? [`আমার মাসিক আয় ${x.f("income")}। নিজের খরচে মামলা চালানোর সামর্থ্য আমার নেই।`] : []), "",
      "অতএব, দুই পক্ষকে ডেকে মীমাংসার ব্যবস্থা করার, আর দরকার হলে সরকারি খরচে আইনি সহায়তা দেওয়ার অনুরোধ করছি।",
    ],
  },
  {
    id: "childmarriage", label: "বাল্যবিবাহ থামাতে", hint: "ইউএনওকে লিখিত খবর। হাতে সময় না থাকলে এখনই ৯৯৯, ১০৯ বা ১০৯৮।", where: "ঘর আর পরিবার",
    what: [
      { key: "child", label: "কার বিয়ে, বয়স কত" },
      { key: "date", label: "বিয়ে কবে, কয়টায়" },
      { key: "place", label: "কোথায়", hint: "চেনার মতো করে লিখুন: গ্রাম, পাড়া, কাছের দোকান বা স্কুল।" },
      { key: "family", label: "অভিভাবকের নাম" },
      { key: "proof", label: "বয়সের প্রমাণ কোথায়", hint: "জন্মনিবন্ধন, স্কুলের খাতা" },
      { key: "story", label: "আর কী জানেন", long: true },
      { key: "upazila", label: "উপজেলা আর জেলা" },
    ],
    who: [{ key: "name", label: "আপনার নাম", hint: "না দিলেও চলে।" }, { key: "phone", label: "মোবাইল নম্বর", type: "tel" }],
    to: ({ f }) => ["উপজেলা নির্বাহী কর্মকর্তা", f("upazila")], subject: "বাল্যবিবাহ বন্ধে জরুরি ব্যবস্থা নেওয়ার আবেদন",
    send: ["চিঠির অপেক্ষায় থাকবেন না। মুখে বা ফোনে খবর দিলেও তারা থামাতে বাধ্য।", "একই খবর থানার ওসি আর মহিলা বিষয়ক কর্মকর্তাকেও দেওয়া যায়।", "ভয় থাকলে নাম না লিখে পাঠান।"],
    body: (x) => [
      `আপনার এলাকায় একটি বাল্যবিবাহের আয়োজন চলছে। যার বিয়ে: ${x.f("child")}।`, "",
      `কবে: ${x.f("date")}`, `কোথায়: ${x.f("place")}`, `অভিভাবক: ${x.f("family")}`, `বয়সের প্রমাণ: ${x.f("proof")}`, "", ...(x.has("story") ? [x.f("story"), ""] : []),
      "অতএব, বাল্যবিবাহ নিরোধ আইন, ২০১৭ অনুযায়ী বিয়েটি এখনই বন্ধ করার অনুরোধ করছি। আমার পরিচয় গোপন রাখবেন।", ...extra(x, "যোগাযোগ", "phone"),
    ],
  },
  {
    id: "harass", label: "যৌন হয়রানির অভিযোগ", hint: "অফিস, কারখানা, স্কুল বা কলেজের অভিযোগ কমিটিকে।", where: "কাজ, অফিস আর সেবা",
    what: [
      { key: "office", label: "প্রতিষ্ঠানের নাম" },
      { key: "date", label: "কোন তারিখে", hint: "বারবার হলে সব তারিখ।" },
      { key: "place", label: "কোথায়" },
      { key: "story", label: "কী হয়েছে", long: true, hint: "কথাটা হুবহু লিখুন। লজ্জার কিছু নেই।" },
      { key: "accused", label: "কে করেছে, তার পদ" },
      { key: "witness", label: "কে দেখেছে বা জানে" },
      { key: "proof", label: "প্রমাণ থাকলে", hint: "মেসেজ, কল, ছবি, সিসিটিভি" },
    ],
    who: [{ key: "name", label: "আপনার নাম" }, { key: "post", label: "আপনার পদ বা শ্রেণি" }, { key: "phone", label: "মোবাইল নম্বর", type: "tel" }],
    to: ({ f }) => ["সভাপতি, যৌন হয়রানির অভিযোগ কমিটি", f("office")], subject: "যৌন হয়রানির লিখিত অভিযোগ",
    send: ["নিজের কপিতে তারিখসহ প্রাপ্তির সই নিন।", "কমিটি না থাকলে প্রতিষ্ঠানের প্রধান বা এইচআরকে দিন। কমিটি না থাকাটাও প্রতিষ্ঠানের দোষ।", "গায়ে হাত দিলে বা জোর করলে কমিটির অপেক্ষা না করে থানায় যাওয়া যায়। হেল্পলাইন ১০৯।"],
    body: (x) => [
      `আমি ${x.f("name")}, ${x.f("post")}, মোবাইল: ${x.f("phone")}। জানাচ্ছি যে, ${x.f("date")} তারিখে, ${x.f("place")} আমার সাথে নিচের ঘটনাটি ঘটেছে:`, "", x.f("story"), "",
      `যার বিরুদ্ধে অভিযোগ: ${x.f("accused")}`, ...extra(x, "সাক্ষী", "witness"), ...extra(x, "প্রমাণ", "proof"), "",
      "অতএব, অভিযোগটি তদন্ত করে ব্যবস্থা নেওয়ার অনুরোধ করছি। আমার পরিচয় গোপন রাখা, আর অভিযোগ করার কারণে আমার যেন কোনো ক্ষতি না হয় সেটা দেখারও অনুরোধ রইল।",
    ],
  },
  {
    id: "bribe", label: "ঘুষের অভিযোগ", hint: "সরকারি অফিসে ঘুষ চেয়েছে বা নিয়েছে। দুর্নীতি দমন কমিশনে।", where: "কাজ, অফিস আর সেবা",
    what: [
      { key: "office", label: "কোন অফিস" },
      { key: "accused", label: "কে চেয়েছে, তার পদ" },
      { key: "work", label: "কোন কাজের জন্য" },
      { key: "amount", label: "কত টাকা" },
      { key: "date", label: "কোন তারিখে" },
      { key: "story", label: "কী হয়েছে", long: true, hint: "কী বলে চেয়েছে হুবহু লিখুন। দিয়ে থাকলে কীভাবে দিয়েছেন।" },
      { key: "proof", label: "প্রমাণ বা সাক্ষী" },
    ],
    who: ME, to: () => ["চেয়ারম্যান", "দুর্নীতি দমন কমিশন"], subject: "ঘুষ দাবি বা নেওয়ার অভিযোগ",
    send: ["টাকা দেওয়ার আগে হলে আগে ১০৬ নম্বরে ফোন করুন, ফ্রি। হাতেনাতে ধরার ব্যবস্থাও করতে পারে।", "কাছের দুদক অফিসে হাতে দিন বা ডাকে পাঠান, এক কপি নিজের কাছে রাখুন।", "যা জানেন শুধু তাই লিখুন। জেনেশুনে মিথ্যা অভিযোগ অপরাধ।"],
    body: (x) => [
      me(x), "", `অফিস: ${x.f("office")}`, `যার বিরুদ্ধে অভিযোগ: ${x.f("accused")}`, `যে কাজের জন্য: ${x.f("work")}`, `টাকার পরিমাণ: ${x.f("amount")}`, `তারিখ: ${x.f("date")}`, "", x.f("story"), "",
      `প্রমাণ বা সাক্ষী: ${x.f("proof")}`, "", "অতএব, বিষয়টি অনুসন্ধান করে আইনানুগ ব্যবস্থা নেওয়ার অনুরোধ করছি।",
    ],
  },
  {
    id: "rti", label: "তথ্য চেয়ে আবেদন", hint: "ফাইল আটকে আছে, বা সরকারি অফিসের কোনো কাগজ দেখতে চান।", where: "কাজ, অফিস আর সেবা",
    what: [
      { key: "office", label: "কোন অফিস" },
      { key: "officeAddress", label: "অফিসের ঠিকানা" },
      { key: "info", label: "কী জানতে চান", long: true, hint: "একটা একটা করে, স্পষ্ট করে। যেমন: আমার আবেদন এখন কার টেবিলে, কবে থেকে।" },
      { key: "trace", label: "খুঁজে পেতে যা লাগবে", hint: "আবেদনের তারিখ, রসিদ বা ফাইল নম্বর" },
      { key: "way", label: "কীভাবে নিতে চান", hint: "ফটোকপি, ইমেইল, বা অফিসে গিয়ে দেখা" },
    ],
    who: [...ME, { key: "email", label: "ইমেইল", hint: "থাকলে।" }],
    to: ({ f }) => ["তথ্য প্রদানের দায়িত্বপ্রাপ্ত কর্মকর্তা", f("office"), f("officeAddress")], subject: "তথ্য অধিকার আইন, ২০০৯-এর ৮ ধারায় তথ্য পাওয়ার আবেদন",
    send: ["মূল আইনে সময় ২০ কার্যদিবস, একাধিক দপ্তর জড়িত থাকলে ৩০। ২০২৬ সালে আইনটা সংশোধন হয়েছে, তাই অফিসে একবার মিলিয়ে নিন।", "অফিসের ছাপানো ফরম থাকলে সেটায় লিখুন। না থাকলে সাদা কাগজে বা ইমেইলে দিলেও চলে।", "কেন জানতে চান সেটা লিখতে হয় না। কপির খরচ লাগতে পারে। অফিসের ভেতরের নোটশিট না-ও দিতে পারে।", POST_SEND[1]!],
    body: (x) => [
      me(x), ...extra(x, "ইমেইল", "email"), "", "তথ্য অধিকার আইন, ২০০৯ অনুযায়ী আমি নিচের তথ্য চাই:", "", x.f("info"), "",
      `তথ্যটি খুঁজে পেতে সহায়ক বিবরণ: ${x.f("trace")}`, `যেভাবে নিতে চাই: ${x.f("way")}`, "", "আইনে বলা সময়ের মধ্যে তথ্য দেওয়ার অনুরোধ করছি। দেওয়া না গেলে কারণটা লিখিতভাবে জানাবেন।",
    ],
  },
  {
    id: "doctor", label: "ডাক্তারের বিরুদ্ধে অভিযোগ", hint: "ভুল চিকিৎসা বা অবহেলা নিয়ে বিএমডিসিতে।", where: "কাজ, অফিস আর সেবা",
    what: [
      { key: "doctor", label: "ডাক্তারের নাম", hint: "প্রেসক্রিপশনে বিএমডিসি নম্বর থাকলে সেটাও।" },
      { key: "hospital", label: "হাসপাতাল বা চেম্বার" },
      { key: "patient", label: "রোগীর নাম, বয়স, আপনার কে হয়" },
      { key: "date", label: "চিকিৎসার তারিখ" },
      { key: "story", label: "কী হয়েছে", long: true, hint: "তারিখ ধরে: কী সমস্যা নিয়ে গেছেন, কী করেছে, পরে কী হলো।" },
      { key: "harm", label: "কী ক্ষতি হয়েছে" },
      { key: "proof", label: "কী কাগজ দিচ্ছেন", hint: "প্রেসক্রিপশন, রিপোর্ট, ভর্তি আর ছাড়পত্র, বিল" },
    ],
    who: ME, to: () => ["রেজিস্ট্রার", "বাংলাদেশ মেডিকেল ও ডেন্টাল কাউন্সিল (বিএমডিসি)"], subject: "চিকিৎসায় অবহেলার অভিযোগ",
    send: ["সব কাগজের কপি দিন, আসলগুলো নিজের কাছে রাখুন।", "হাসপাতালের বিরুদ্ধে হলে স্বাস্থ্য অধিদপ্তর বা জেলার সিভিল সার্জনকে দিন।", "বিএমডিসি জেল বা ক্ষতিপূরণ দেয় না। তার জন্য আলাদা মামলা, উকিলের জন্য ১৬৬৯৯।", POST_SEND[0]!],
    body: (x) => [
      me(x), "", `ডাক্তার: ${x.f("doctor")}`, `হাসপাতাল বা চেম্বার: ${x.f("hospital")}`, `রোগী: ${x.f("patient")}`, `চিকিৎসার তারিখ: ${x.f("date")}`, "", x.f("story"), "",
      `যে ক্ষতি হয়েছে: ${x.f("harm")}`, `সংযুক্ত কাগজ: ${x.f("proof")}`, "", "অতএব, অভিযোগটি তদন্ত করে ব্যবস্থা নেওয়ার অনুরোধ করছি।",
    ],
  },
];

/** ঘটনা আর উত্তর থেকে কোন চিঠি কাজে লাগে, সবচেয়ে দরকারিটা আগে। কিছু না থাকলে ফাঁকা। */
export function lettersFor(topic: Pick<Topic, "id" | "door">, answers: Answers): LetterKind[] {
  const is = (question: string, ...options: string[]) => options.some((o) => answers[question]?.includes(o));
  switch (topic.id) {
    case "consumer": return ["consumer"];
    case "transport-fare": return ["consumer", "gd"];
    case "wages-job": return is("job", "home") ? ["mediation"] : is("job", "gov") ? [] : ["wage"];
    case "rent-house": return ["rent", "mediation"];
    case "fraud-money": return is("how", "cheque") ? ["cheque", "mediation"] : is("how", "loan") ? ["money", "village"] : is("how", "trust") ? ["complaint", "money"] : is("how", "wrong") ? ["gd"] : is("online", "yes") ? ["online", "complaint"] : ["complaint", "money"];
    case "overseas-fraud": return ["manpower", "complaint"];
    case "bribe-official": return is("who", "police") ? ["sp", "bribe"] : is("what", "delay", "wrong") ? ["rti", "bribe"] : ["bribe"];
    case "medical-negligence": return is("what", "bill") ? ["consumer"] : is("what", "held") ? ["complaint"] : ["doctor", "complaint"];
    case "online-harassment": return ["online", "gd"];
    case "defamation": return is("where", "online") ? ["online", "gd"] : ["gd"];
    case "work-harassment": return ["harass", "complaint"];
    case "street-harassment": return is("what", "touch", "forced") ? ["complaint", "harass"] : ["gd", "harass"];
    case "child-marriage": return is("when", "done") ? ["mediation"] : ["childmarriage"];
    case "divorce-dower": return ["mediation"];
    case "parents-neglect": return is("what", "beat") ? ["complaint", "mediation"] : ["mediation"];
    case "land-house": return is("what", "family") ? ["mediation", "village"] : is("what", "fire", "forged") || is("armed", "yes") ? ["complaint", "gd"] : ["gd", "village"];
    case "neighbour-nuisance": case "animal-harm": return ["gd", "village"];
    case "domestic-violence": return ["complaint", "mediation"];
    case "physical-assault": return is("injury", "grievous") || is("weapon", "dangerous") || is("intent", "yes") ? ["complaint", "sp"] : is("injury", "none") ? ["gd", "village"] : ["complaint", "village"];
    case "theft-robbery": case "acid-burn": case "death-family": case "sexual-violence": case "confinement": case "trafficking":
    case "extortion": case "suicide-abetment": case "road-accident": case "child-abuse": case "marriage-promise": return ["complaint", "sp"];
    case "custody-torture": return ["sp"];
    case "false-case": return is("stage", "threat") ? ["gd"] : [];
    default: return topic.door === "victim" ? ["gd", "complaint"] : [];
  }
}

/** চিঠিটা টুকরা করে, যাতে পাতায় মানুষের লেখা অংশ আলাদা করে দেখানো যায়। */
export function letterParts(kind: LetterKind, fields: LetterFields, today: string): Part[] {
  const letter = LETTERS.find((l) => l.id === kind)!;
  // \u0001 আর \u0002-এর মাঝে একটা ঘর: আগে তার নাম, \u0003-এর পরে মানুষের লেখা। লেখা না থাকলে ঘরটা ফাঁকা।
  const has = (key: string) => Boolean(fields[key]?.trim());
  const f = (key: string) => (has(key) ? `\u0001${key}\u0003${fields[key]!.trim().replace(/[\u0001-\u0003]/g, "")}\u0002` : `\u0001${key}\u0002`);
  const x = { f, has };
  const text = [
    `তারিখ: ${today}`, "", "বরাবর", ...letter.to(x), "", `বিষয়: ${letter.subject}।`, "", "জনাব,",
    ...letter.body(x), "", "বিনীত", "", `স্বাক্ষর: ${BLANK}`, `নাম: ${f("name")}`,
  ].join("\n").replace(/\n{3,}/g, "\n\n");
  return text.split(/(\u0001[^\u0002]*\u0002)/).filter(Boolean).map((part): Part => {
    if (!part.startsWith("\u0001")) return { text: part, state: "fixed" };
    const [key, filled] = part.slice(1, -1).split("\u0003");
    return filled ? { text: filled, state: "filled", key } : { text: BLANK, state: "blank", key };
  });
}

export const buildLetter = (kind: LetterKind, fields: LetterFields, today: string) =>
  letterParts(kind, fields, today).map((p) => p.text).join("");
