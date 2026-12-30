"use client";

import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, ViewTransition } from "react";
import { flushSync } from "react-dom";
import { HOME, memory, WIPE, type GuideState } from "@/lib/memory";
import { matchRules } from "@/lib/rules";
import { rankTopics, readAnswers } from "@/lib/story";
import type { AiResult, Answers, Door, Reviewed, Section, Topic } from "@/lib/types";
import { Questions } from "./guide/Questions";
import { Result } from "./guide/Result";
import { Start } from "./guide/Start";

type Props = {
  topics: Reviewed<Topic>[];
  sections: Reviewed<Section>[];
  /** false মানে AI সেবাদাতা লেখা জমা রাখতে পারে */
  aiPrivate: boolean;
  aiReady: boolean;
};

type View = "start" | "questions" | "result";

const EMPTY: GuideState = { story: "", topicId: null, answers: {}, danger: false, done: [] };
const historyView = () => (window.history.state as { guide?: View } | null)?.guide;

export type Found = { rule: ReturnType<typeof matchRules>[number]; section: Reviewed<Section> }[];

// কারো লেখা বা উত্তর URL, ব্রাউজার স্টোরেজ বা সার্ভারে রাখা হয় না; পাতা বন্ধ করলেই শেষ।
export function Guide({ topics, sections, aiPrivate, aiReady }: Props) {
  // পুরো পাতা লোড হলে memory সবসময় খালি, তাই সার্ভারের HTML-এর সাথে মেলে।
  const [entry] = useState((): { state: GuideState; view: View } => {
    const asked = memory.open;
    if (asked && topics.some((t) => t.id === asked.topicId)) {
      return { state: { ...EMPTY, topicId: asked.topicId, answers: asked.answers ?? {}, story: asked.story ?? "" }, view: "questions" };
    }
    if (memory.guide) return { state: memory.guide, view: historyView() ?? "start" };
    return { state: EMPTY, view: "start" };
  });
  const [state, setState] = useState(entry.state);
  const [view, setView] = useState<View>(entry.view);
  const [door, setDoor] = useState<Door>("victim");
  const [guessed, setGuessed] = useState<string[]>(() => (entry.view === "questions" && memory.open?.answers ? Object.keys(memory.open.answers) : []));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const shown = useRef(view);

  const update = useCallback((patch: Partial<GuideState>) => setState((s) => ({ ...s, ...patch })), []);

  const clear = useCallback(() => {
    memory.guide = null;
    setState(EMPTY);
    setGuessed([]);
    setMessage("");
    setView("start");
  }, []);

  useEffect(() => {
    memory.open = null;
    // ফোনের "পেছনে" বোতামে যেন সাইট ছেড়ে না গিয়ে আগের ধাপে যায়।
    const back = () => setView(historyView() ?? entry.view);
    const home = () => setView("start");
    const wipe = () => flushSync(clear);
    window.addEventListener("popstate", back);
    window.addEventListener(HOME, home);
    window.addEventListener(WIPE, wipe);
    return () => {
      window.removeEventListener("popstate", back);
      window.removeEventListener(HOME, home);
      window.removeEventListener(WIPE, wipe);
    };
  }, [clear, entry.view]);

  useEffect(() => {
    memory.guide = state;
  }, [state]);

  // আঁকার আগেই ওপরে নেওয়া লাগে, নইলে নম্বরগুলো ভুল জায়গা থেকে উড়ে আসে।
  useLayoutEffect(() => {
    if (shown.current === view) return;
    shown.current = view;
    window.scrollTo({ top: 0, behavior: "instant" });
    top.current?.focus({ preventScroll: true });
  }, [view]);

  function go(next: View) {
    window.history.pushState({ guide: next }, "");
    startTransition(() => setView(next));
  }

  function open(id: string, filled: Answers = {}, note = "") {
    // একই ঘটনায় ফিরে এলে আগের উত্তর থাকে, নতুন লেখায় যা আছে সেটা তার ওপর বসে।
    const same = id === state.topicId;
    update({ topicId: id, answers: same ? { ...state.answers, ...filled } : filled, done: same ? state.done : [] });
    setGuessed(Object.keys(filled));
    setMessage(note);
    go("questions");
  }

  async function send() {
    const story = state.story.trim();
    if (story.length < 10) {
      setMessage("আরেকটু খুলে লিখুন: কে, কোথায়, কী করেছে।");
      return;
    }
    // AI না থাকলে লেখাটা ফোনের বাইরেই যায় না, এখানেই মেলানো হয়।
    if (!aiReady) {
      const guess = rankTopics(story, topics)[0]?.topic;
      if (guess) open(guess.id, readAnswers(story, guess).answers);
      else setMessage("কোন ঘটনা সেটা ধরতে পারিনি। অন্য শব্দে লিখুন, বা নিচ থেকে কাছাকাছিটা বেছে নিন।");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/understand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ story }),
      });
      const body = (await response.json()) as AiResult & { source: string; error?: string };
      if (!response.ok) {
        setMessage(body.error ?? "এখন বোঝা যাচ্ছে না। নিচ থেকে নিজে বেছে নিন।");
      } else {
        update({ danger: body.danger });
        if (body.topic) open(body.topic, body.answers);
        else setMessage("কোন ঘটনা সেটা ধরতে পারিনি। নিচ থেকে কাছাকাছিটা বেছে নিন।");
      }
    } catch {
      setMessage("ইন্টারনেট সংযোগে সমস্যা। আবার চেষ্টা করুন, বা নিচ থেকে নিজে বেছে নিন।");
    } finally {
      setBusy(false);
    }
  }

  const topic = topics.find((t) => t.id === state.topicId);
  const rules = topic ? matchRules(topic, state.answers) : [];
  const found: Found = rules.flatMap((rule) => {
    const section = sections.find((s) => s.id === rule.section);
    return section ? [{ rule, section }] : [];
  });
  const alarm = state.danger && (
    <p className="alarm" role="alert">এখন বিপদে থাকলে আগে <a href="tel:999">৯৯৯ নম্বরে কল করুন</a>।</p>
  );
  const current = view === "start" || !topic ? "start" : view;

  return (
    <ViewTransition key={current} enter="page" exit="page" default="none">
      <div ref={top} tabIndex={-1} className={`page tone-${current === "start" ? door : topic!.door}`}>
        {current === "start" && (
          <Start
            topics={topics} sections={sections} door={door} setDoor={setDoor}
            story={state.story} setStory={(story) => update({ story })}
            aiReady={aiReady} aiPrivate={aiPrivate} busy={busy} message={message}
            send={send} open={open} alarm={alarm}
          />
        )}
        {current === "questions" && (
          <Questions
            key={topic!.id} topic={topic!} answers={state.answers} guessed={guessed} found={found} message={message} alarm={alarm}
            onPick={(id, picked) => {
              setGuessed((list) => list.filter((q) => q !== id));
              setState((s) => ({ ...s, answers: { ...s.answers, [id]: picked } }));
            }}
            onDone={() => go("result")}
          />
        )}
        {current === "result" && (
          <Result
            topic={topic!} state={state} found={found} hidden={rules.length - found.length} alarm={alarm}
            toggle={(text) => update({ done: state.done.includes(text) ? state.done.filter((d) => d !== text) : [...state.done, text] })}
            restart={() => { window.history.pushState({ guide: "start" }, ""); startTransition(clear); }}
          />
        )}
      </div>
    </ViewTransition>
  );
}
