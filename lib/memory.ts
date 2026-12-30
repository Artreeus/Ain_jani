import type { LetterKind } from "./letter";
import type { Answers } from "./types";

// পাতা বদলালেও যেন উত্তর না হারায়, আবার কোথাও জমাও না থাকে: শুধু এই ট্যাবের মেমোরিতে।
// ট্যাব বন্ধ, রিলোড বা "দ্রুত বের হন" চাপলেই শেষ। URL বা ব্রাউজার স্টোরেজে কিছু যায় না।
export type GuideState = {
  story: string;
  topicId: string | null;
  answers: Answers;
  danger: boolean;
  /** যে কাজ আর প্রমাণে টিক দেওয়া হয়েছে */
  done: string[];
};

/** লেখার ঘর থেকে বোঝা জিনিস, যেটা মানুষ নিজে ঠিক করেছে সেটাসহ। */
export type StoryState = { text: string; topicId: string | null; fixed: Record<string, Answers> };

type Memory = {
  guide: GuideState | null;
  /** অন্য পাতা থেকে শুরুর পাতায় একটা ঘটনা খুলতে */
  open: { topicId: string; answers?: Answers; story?: string } | null;
  letter: { kind: LetterKind; story?: string } | null;
  /** আইনের পাতায় লেখা ঘটনা, ধারার পাতা দেখে ফিরে এলে যেন থাকে */
  law: StoryState | null;
  /** কাগজের পাতায় লেখা মামলার কাগজ */
  paper: string | null;
};
const EMPTY: Memory = { guide: null, open: null, letter: null, law: null, paper: null };
export const memory: Memory = { ...EMPTY };
export const clearMemory = () => { Object.assign(memory, EMPTY); };

/** সব পাতাকে বলে: যা লেখা হয়েছে মুছে ফেলো। */
export const WIPE = "ain-jani:wipe";
export const HOME = "ain-jani:home";
