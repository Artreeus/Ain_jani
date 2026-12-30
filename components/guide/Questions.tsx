"use client";

import { useRef, useState, ViewTransition } from "react";
import { unanswered } from "@/lib/rules";
import type { Answers, Question, Topic } from "@/lib/types";
import type { Found } from "../Guide";
import { Dhara } from "../Dhara";

const bn = (n: number) => n.toLocaleString("bn-BD");

type Props = {
  topic: Topic;
  answers: Answers;
  guessed: string[];
  found: Found;
  message: string;
  alarm: React.ReactNode;
  onPick: (questionId: string, picked: string[]) => void;
  onDone: () => void;
};

export function Questions({ topic, answers, guessed, found, message, alarm, onPick, onDone }: Props) {
  const [open, setOpen] = useState<string | null>(() => unanswered(topic, answers)[0]?.id ?? null);
  const [need, setNeed] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const missing = unanswered(topic, answers);
  const answered = topic.questions.length - missing.length;

  function show(id: string | null) {
    setOpen(id);
    // ভাঁজ খোলার পরে মাপ ঠিক হয়, তাই একটু পরে জায়গামতো নেওয়া।
    requestAnimationFrame(() => {
      const target = id ? form.current?.querySelector<HTMLElement>(`#q-${id} .q-head`) : document.getElementById("see");
      target?.focus({ preventScroll: true });
      if (id) setTimeout(() => document.getElementById(`q-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 260);
    });
  }

  function next(from: string, now: Answers) {
    const at = topic.questions.findIndex((q) => q.id === from);
    const left = unanswered(topic, now).filter((q) => q.id !== from);
    show((left.find((q) => topic.questions.indexOf(q) > at) ?? left[0])?.id ?? null);
  }

  function pick(q: Question, option: string, tapped: boolean) {
    clearTimeout(timer.current);
    setNeed(false);
    const before = answers[q.id] ?? [];
    const picked = !q.multi ? [option] : before.includes(option) ? before.filter((o) => o !== option) : [...before, option];
    onPick(q.id, picked);
    // কিবোর্ডের তীর চাপলেও উত্তর বদলায়, তখন নিজে থেকে এগোনো যাবে না।
    if (tapped && !q.multi) timer.current = setTimeout(() => next(q.id, { ...answers, [q.id]: picked }), 380);
  }

  const tapped = useRef(false);

  return (
    <>
      <div className="field">
        <div className="wrap">
          {alarm}
          <button type="button" className="back" onClick={() => window.history.back()}>← অন্য ঘটনা</button>
          <h1><ViewTransition name="topic-title" share="morph" default="none"><span className="title">{topic.title}</span></ViewTransition></h1>
          <p className="lead">
            {guessed.length > 0 ? "আপনার লেখা থেকে কিছু উত্তর বসানো হয়েছে, মিলিয়ে নিন।" : "উত্তর দিতে থাকুন, ধারার নম্বর পাশে জমতে থাকবে।"}
          </p>
          <div className="pips" role="img" aria-label={`${bn(topic.questions.length)}টা প্রশ্নের ${bn(answered)}টার উত্তর হয়েছে`}>
            {topic.questions.map((q) => <span key={q.id} className={answers[q.id]?.length ? "on" : undefined} />)}
          </div>
        </div>
      </div>

      <div className="wrap split ask">
        <form
          id="answers"
          ref={form}
          onSubmit={(e) => {
            e.preventDefault();
            if (!missing.length) return onDone();
            setNeed(true);
            show(missing[0]!.id);
          }}
        >
          {message && <p className="message" role="status">{message}</p>}
          {topic.questions.map((q) => {
            const isOpen = open === q.id;
            const picked = q.options.filter((o) => answers[q.id]?.includes(o.id));
            return (
              <div key={q.id} id={`q-${q.id}`} className={isOpen ? "q open" : "q"}>
                <button type="button" className="q-head" aria-expanded={isOpen} aria-controls={`b-${q.id}`} onClick={() => show(isOpen ? null : q.id)}>
                  <span id={`t-${q.id}`}>{q.text}</span>
                  {!isOpen && picked.length > 0 && <mark>{picked.map((o) => o.label).join(", ")}</mark>}
                </button>
                <div className="q-body" id={`b-${q.id}`} inert={!isOpen}>
                  <div role={q.multi ? "group" : "radiogroup"} aria-labelledby={`t-${q.id}`}>
                    {guessed.includes(q.id) && <p className="small">লেখা থেকে বসানো, ভুল হলে বদলে দিন।</p>}
                    {q.help && <p className="small">{q.help}</p>}
                    {q.multi && <p className="small">একাধিক বেছে নেওয়া যায়।</p>}
                    {need && isOpen && !picked.length && <p className="need" role="alert">আগে এটার একটা উত্তর বেছে নিন।</p>}
                    {q.options.map((o) => (
                      <label key={o.id} className="option" onPointerDown={() => { tapped.current = true; }} onKeyDown={() => { tapped.current = false; }}>
                        <input
                          type={q.multi ? "checkbox" : "radio"}
                          name={q.id}
                          checked={answers[q.id]?.includes(o.id) ?? false}
                          onChange={() => pick(q, o.id, tapped.current)}
                        />
                        <span>{o.label}</span>
                      </label>
                    ))}
                    <button type="button" className="secondary next" disabled={!picked.length} onClick={() => next(q.id, answers)}>
                      {missing.filter((m) => m.id !== q.id).length ? "পরের প্রশ্ন" : "শেষ"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </form>

        <aside className="tray" aria-label="মিলে যাওয়া ধারা">
          <p className="tray-title" role="status">
            {found.length ? <><b>{bn(found.length)}টা</b> মিলছে এ পর্যন্ত</> : "উত্তর দিলে নম্বর এখানে জমবে"}
          </p>
          <ul>
            {found.map(({ rule, section }) => (
              <li key={section.id} className={rule.level === "maybe" ? "maybe" : undefined}>
                <ViewTransition name={`dhara-${section.id}`} share="morph" default="none">
                  <span className="tray-number"><Dhara value={section.number} /></span>
                </ViewTransition>
                <span className="tray-name">{section.title}</span>
              </li>
            ))}
          </ul>
          <button id="see" type="submit" form="answers" className={missing.length ? "primary waiting" : "primary"}>
            {missing.length ? `আর ${bn(missing.length)}টা প্রশ্ন` : "ফলাফল দেখুন"}
          </button>
        </aside>
      </div>
    </>
  );
}
