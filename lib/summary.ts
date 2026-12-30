import { maxText } from "./punish.ts";
import type { Answers, Rule, Section, Step, Topic } from "./types.ts";

export type SummaryInput = {
  topic: Topic;
  story: string;
  answers: Answers;
  found: { rule: Rule; section: Section }[];
  steps: Step[];
  evidence: { text: string }[];
  done: string[];
  today: string;
};

/** উকিল বা লিগ্যাল এইড অফিসে দেখানোর এক পাতার কাগজ। */
export function buildSummary({ topic, story, answers, found, steps, evidence, done, today }: SummaryInput): string {
  const box = (text: string) => (done.includes(text) ? "[হয়েছে]" : "[বাকি]");
  return [
    `বিষয়: ${topic.title}`,
    `তারিখ: ${today}`,
    ...(story.trim() ? ["", "নিজের কথায়", story.trim()] : []),
    "",
    "প্রশ্নের উত্তর",
    ...topic.questions.map((q) => {
      const picked = q.options.filter((o) => answers[q.id]?.includes(o.id)).map((o) => o.label);
      return `${q.text} ${picked.join("; ") || "উত্তর নেই"}`;
    }),
    "",
    "যে ধারাগুলো মিলতে পারে",
    ...found.map(({ rule, section }) =>
      [`${section.law}, ${section.law.includes("সংবিধান") ? "অনুচ্ছেদ" : "ধারা"} ${section.number}: ${section.title}`, section.max ? `সর্বোচ্চ ${maxText(section.max)}` : "", rule.level === "maybe" ? "নিশ্চিত না" : ""]
        .filter(Boolean)
        .join(", "),
    ),
    ...(found.length ? [] : ["সরাসরি কোনো ধারা মেলেনি"]),
    "",
    "করার কাজ",
    ...steps.map((s) => `${box(s.title)} ${s.title}`),
    "",
    "প্রমাণ",
    ...evidence.map((e) => `${box(e.text)} ${e.text}`),
    "",
    "আইন জানি সাইট থেকে বানানো। এটা উকিলের পরামর্শ না, কোন ধারা লাগবে তা ঠিক করবে পুলিশ ও আদালত।",
  ].join("\n");
}
