import type { Answers, Question, Rule, Topic, When } from "./types.ts";

export function matches(when: When | undefined, answers: Answers): boolean {
  if (!when) return true;
  return Object.entries(when).every(([question, wanted]) =>
    (answers[question] ?? []).some((picked) => wanted.includes(picked)),
  );
}

/** একই ধারা একাধিক নিয়মে মিললে "main" নিয়মটা থাকে। */
export function matchRules(topic: Topic, answers: Answers): Rule[] {
  const best = new Map<string, Rule>();
  for (const rule of topic.rules) {
    if (!matches(rule.when, answers)) continue;
    const seen = best.get(rule.section);
    if (!seen || (seen.level === "maybe" && rule.level === "main")) {
      best.set(rule.section, rule);
    }
  }
  return [...best.values()].sort(
    (a, b) => Number(a.level === "maybe") - Number(b.level === "maybe"),
  );
}

export function unanswered(topic: Topic, answers: Answers): Question[] {
  return topic.questions.filter((q) => !answers[q.id]?.length);
}

/** বাইরে থেকে আসা উত্তর থেকে শুধু আমাদের তালিকায় থাকা প্রশ্ন আর অপশন রাখে। */
export function cleanAnswers(topic: Topic, raw: unknown): Answers {
  const clean: Answers = {};
  if (typeof raw !== "object" || raw === null) return clean;
  const source = raw as Record<string, unknown>;
  for (const q of topic.questions) {
    if (!Object.hasOwn(source, q.id)) continue;
    const value = source[q.id];
    const list = Array.isArray(value) ? value : [value];
    const allowed = q.options.map((o) => o.id).filter((id) => list.includes(id));
    if (allowed.length) clean[q.id] = q.multi ? allowed : allowed.slice(0, 1);
  }
  return clean;
}
