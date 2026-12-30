"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type { StoryState } from "@/lib/memory";
import { likely, nextQuestion, rankTopics, readAnswers, type Likely } from "@/lib/story";
import type { Answers, Question, Section, Topic } from "@/lib/types";

export type StoryNumber<S> = Likely & { law: S };
export type Fact = { question: Question; labels: string[]; read: boolean };

const NONE: StoryState = { text: "", topicId: null, fixed: {} };

/** লেখা থেকে ঘটনা, জানা উত্তর আর ধারার নম্বর। সবই ফোনের ভেতরে; শুরুর পাতা আর আইনের পাতা দুটোই এটা ব্যবহার করে। */
export function useStory<S extends Pick<Section, "id">>(text: string, topics: Topic[], sections: S[], start?: StoryState | null) {
  const later = useDeferredValue(text);
  const [chosen, setChosen] = useState(start?.topicId ?? null);
  const [fixed, setFixed] = useState<Record<string, Answers>>(start?.fixed ?? NONE.fixed);
  const empty = !text.trim();
  useEffect(() => {
    if (!empty) return;
    setChosen(null);
    setFixed(NONE.fixed);
  }, [empty]);

  const guesses = useMemo(() => (later.trim().length > 2 ? rankTopics(later, topics).slice(0, 3) : []), [later, topics]);
  const guess = guesses.find((g) => g.topic.id === chosen) ?? guesses[0];
  const topic = guess?.topic;
  const read = useMemo(() => (topic ? readAnswers(later, topic) : { answers: {}, words: [] }), [later, topic]);
  const answers: Answers = topic ? Object.fromEntries(Object.entries({ ...read.answers, ...fixed[topic.id] }).filter(([, picked]) => picked.length)) : {};
  const numbers: StoryNumber<S>[] = topic
    ? likely(topic, answers).flatMap((l) => {
        const law = sections.find((s) => s.id === l.section);
        return law ? [{ ...l, law }] : [];
      })
    : [];
  const facts: Fact[] = (topic?.questions ?? []).flatMap((question) => {
    const picked = answers[question.id] ?? [];
    if (!picked.length) return [];
    return [{ question, labels: question.options.filter((o) => picked.includes(o.id)).map((o) => o.label), read: !fixed[topic!.id]?.[question.id] }];
  });

  return {
    topic,
    others: guesses.filter((g) => g !== guess).map((g) => g.topic),
    words: guess ? [...guess.words, ...read.words] : [],
    answers,
    numbers,
    facts,
    question: topic ? nextQuestion(topic, answers) : null,
    choose: setChosen,
    /** ফাঁকা তালিকা মানে লেখা থেকে যা ধরা হয়েছিল সেটা ভুল */
    answer: (question: string, picked: string[]) => {
      if (topic) setFixed((all) => ({ ...all, [topic.id]: { ...all[topic.id], [question]: picked } }));
    },
    state: { text, topicId: chosen, fixed } satisfies StoryState,
  };
}

/** কোন উত্তর পেলে ধারাটা লাগবে, এক লাইনে। */
export const conditionText = (item: Likely) =>
  item.need.map(({ question, options }) => `${question.text} "${question.options.filter((o) => options.includes(o.id)).map((o) => o.label).join('" বা "')}"`).join(" আর ");
