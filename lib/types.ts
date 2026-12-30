/** প্রশ্নের উত্তর: প্রশ্নের id → বেছে নেওয়া অপশনের id-গুলো। */
export type Answers = Record<string, string[]>;

/** সব প্রশ্ন মিলতে হবে; একটা প্রশ্নের ভেতরে যেকোনো একটা অপশন মিললেই হবে। */
export type When = Record<string, string[]>;

export type Max = number | "life" | "death";

export type Procedure = {
  /** ওয়ারেন্ট ছাড়া পুলিশ ধরতে পারে। part = একই ধারার কোন অংশ তার ওপর আলাদা, base = মূল অপরাধ যেমন তেমন (সাহায্য, দলের দায়, চেষ্টা) */
  arrest?: boolean | "part" | "base";
  /** জামিনযোগ্য */
  bail?: boolean | "part" | "base";
  /** court = আদালতের অনুমতি নিয়ে, private = শুধু ব্যক্তির ক্ষতি হলে */
  settle?: "yes" | "court" | "private" | "part" | "base" | "no";
};

/** সময়সীমা। waits = শেষ তারিখ না, এই সময়ের পরে কিছু কার্যকর হয়। */
export type Deadline = { label: string; from: string; days?: number; months?: number; waits?: boolean };

export type Section = {
  id: string;
  /** offence = অপরাধ ও শাস্তি, right = অধিকার বা নিয়ম */
  kind: "offence" | "right";
  law: string;
  number: string;
  title: string;
  meaning: string;
  /** অপরাধে না থাকলে সাইটে "যাচাই বাকি" দেখায়। */
  punishment?: string;
  /** সর্বোচ্চ সাজা, সাজার মাপকাঠি আঁকতে: বছর, যাবজ্জীবন বা মৃত্যুদণ্ড। */
  max?: Max;
  /** যেটা উৎস থেকে জানা যায়নি সেটা থাকে না, সাইটে "যাচাই বাকি" দেখায়। */
  procedure?: Procedure;
  deadlines?: Deadline[];
  sourceUrl: string;
  sourceNote: string;
};

/** তালিকা আর খোঁজার জন্য একটা ধারার যতটুকু লাগে */
export type LawCard = Pick<Section, "id" | "kind" | "law" | "number" | "title" | "meaning" | "punishment" | "max" | "procedure">;

export type Question = {
  id: string;
  text: string;
  help?: string;
  multi?: boolean;
  /** words: লেখায় এই শব্দ থাকলে এই উত্তর ধরা হয়, নিয়মগুলো lib/story.ts-এ */
  options: { id: string; label: string; words?: string[] }[];
};

export type Rule = {
  section: string;
  when: When;
  /** main = বর্ণনার সাথে মেলে, maybe = আরও তথ্য পেলে লাগতে পারে */
  level: "main" | "maybe";
  why: string;
};

export type Note = {
  text: string;
  when?: When;
  url?: string;
  /** লাল সতর্কতা, সবার ওপরে */
  urgent?: boolean;
  /** ধারার তালিকার আগে, যাতে শুধু নিচের শাস্তি দেখে কেউ ভুল না বোঝে */
  first?: boolean;
};
export type Step = { title: string; body: string; when?: When };

/** victim = আমার সাথে অন্যায় হয়েছে, accused = আমার নামে মামলা, police = পুলিশের সামনে */
export type Door = "victim" | "accused" | "police";

export type Topic = {
  id: string;
  door: Door;
  group: string;
  title: string;
  short: string;
  /** ফলাফলের পাতার আলাদা শিরোনাম; count-এ {n} মানে কয়টা ধারা। */
  headings?: { sections: string; evidence: string; count: string };
  keywords: string[];
  questions: Question[];
  rules: Rule[];
  notes: Note[];
  steps: Step[];
  evidence: { text: string; when?: When }[];
};

/** "সত্যি না ভুল" কার্ড */
export type Fact = { id: string; claim: string; truth: boolean; answer: string; section?: string };

/** পুলিশের সামনে এক নজরে পড়ার কার্ড */
export type PoliceCard = { id: string; title: string; lines: string[]; topic: string; sections: string[] };

/** হাতে আসা কাগজের ধরন। words লেখায় থাকলে চেনা যায় */
export type PaperKind = {
  id: string;
  title: string;
  words: string[];
  what: string;
  now: string[];
  urgent?: boolean;
  /** মামলার পথে কোথায়; দেওয়ানি বা মামলার আগের কাগজে থাকে না */
  stage?: string;
  letter?: string;
  topic?: string;
};

/** মামলার কাগজের কঠিন কথা, সহজ করে */
export type Term = { id: string; term: string; words: string[]; meaning: string };

/** ফৌজদারি মামলার একটা ধাপ */
export type Stage = {
  id: string;
  title: string;
  /** আইনে বাঁধা সময় থাকলে, ছোট করে */
  time?: string;
  what: string;
  accused: string[];
  victim: string[];
  sections: string[];
};

/** পুলিশের সামনে কথা বলার মহড়া */
export type Drill = {
  id: string;
  title: string;
  hint: string;
  who: string;
  scene: string;
  topic: string;
  /** good: 2 = ভালো, 1 = চলে, 0 = বিপদ বাড়ে */
  turns: { say: string; options: { text: string; good: 0 | 1 | 2; why: string; section?: string }[] }[];
  keep: string[];
};

export type ReviewStatus = "draft" | "approved" | "rejected";

export type Review = {
  status: ReviewStatus;
  reviewerName: string | null;
  reviewedAt: string | null;
};

export type Reviewed<T> = T & { review: Review };

export type AiResult = {
  topic: string | null;
  answers: Answers;
  danger: boolean;
};
