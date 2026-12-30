"use client";

import Link from "next/link";
import { useRef, useState, ViewTransition } from "react";
import { todayInDhaka, bnDate } from "@/lib/deadline";
import { LETTERS, lettersFor } from "@/lib/letter";
import { memory, type GuideState } from "@/lib/memory";
import { matches } from "@/lib/rules";
import { buildSummary } from "@/lib/summary";
import type { Note, Reviewed, Topic } from "@/lib/types";
import { DeadlineRow } from "../Deadlines";
import { SectionNumber } from "../Dhara";
import type { Found } from "../Guide";
import { Procedure, Ruler } from "../Punish";
import { allDraft, Stamp } from "../Stamp";

const bn = (n: number) => n.toLocaleString("bn-BD");

type Props = {
  topic: Reviewed<Topic>;
  state: GuideState;
  found: Found;
  hidden: number;
  alarm: React.ReactNode;
  toggle: (text: string) => void;
  restart: () => void;
};

export function Result({ topic, state, found, hidden, alarm, toggle, restart }: Props) {
  const { answers, done } = state;
  const notes = topic.notes.filter((n) => matches(n.when, answers));
  const steps = topic.steps.filter((s) => matches(s.when, answers));
  const evidence = topic.evidence.filter((e) => matches(e.when, answers));
  const deadlines = found.flatMap(({ section }) => (section.deadlines ?? []).map((d) => ({ ...d, section: section.id })));
  const heading = topic.headings?.count ?? "আপনার উত্তরের সাথে {n}টা ধারা মেলে";
  const victim = topic.door === "victim";
  const draft = allDraft([topic, ...found.map((f) => f.section)]);
  const letter = lettersFor(topic, answers)[0];
  const [paper, setPaper] = useState("");
  const [copied, setCopied] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  const showNote = (n: Note) => (
    <p key={n.text} className={n.first ? "note first" : "note"}>
      {n.text} {n.url && <a href={n.url} target="_blank" rel="noreferrer">আইনটা দেখুন</a>}
    </p>
  );

  function makePaper() {
    setPaper(buildSummary({ topic, story: state.story, answers, found, steps, evidence, done, today: bnDate(todayInDhaka()) }));
    setCopied("");
    dialog.current?.showModal();
  }

  const tick = (text: string, body?: string) => (
    <li key={text} className="tick-row">
      <label>
        <input type="checkbox" checked={done.includes(text)} onChange={() => toggle(text)} />
        <span><strong>{text}</strong></span>
      </label>
      {body && <p>{body}</p>}
    </li>
  );
  const doneSteps = steps.filter((s) => done.includes(s.title)).length;

  const laws = (
    <section id="laws" className="laws-found">
      <h2>{victim ? "কোন ধারা, কী সাজা" : topic.headings?.sections}</h2>
      {draft && found.length > 0 && <Stamp review={topic.review} />}
      <ol>
        {found.map(({ rule, section }) => (
          <li key={section.id} className={rule.level === "maybe" ? "law maybe" : "law"}>
            <ViewTransition name={`dhara-${section.id}`} share="morph" default="none">
              <div className="law-number"><SectionNumber number={section.number} /></div>
            </ViewTransition>
            <div className="law-body">
              <h3>{section.title}</h3>
              <p className="level">{section.kind === "right" ? "আপনার অধিকার" : rule.level === "main" ? "আপনার উত্তরের সাথে মেলে" : "লাগতে পারে"}: {rule.why}</p>
              {section.kind === "right" ? <p>{section.meaning}</p> : (
                <>
                  {section.max !== undefined && <Ruler max={section.max} />}
                  <p className="punishment">{section.punishment ?? "শাস্তির অঙ্ক যাচাই বাকি।"}</p>
                </>
              )}
              <details>
                <summary>{section.kind === "right" ? "কোন আইন, উৎস কী" : "জামিন, আপস, আর ধারাটা কী বলে"}</summary>
                <div>
                  {section.kind === "offence" && <><p>{section.meaning}</p><Procedure section={section} /></>}
                  <p className="small">{section.law}। <a href={section.sourceUrl} target="_blank" rel="noreferrer">উৎস</a>। {section.sourceNote}</p>
                </div>
              </details>
              {!draft && <Stamp review={section.review} />}
            </div>
          </li>
        ))}
      </ol>
      {hidden > 0 && <p className="small">আরও {bn(hidden)}টা ধারা মিলেছে, কিন্তু যাচাই শেষ হয়নি বলে দেখানো হচ্ছে না।</p>}
      {victim && (
        <p className="note">
          জেনেশুনে কারো নামে মিথ্যা অভিযোগ করাও অপরাধ। দণ্ডবিধির ২১১ ধারায় ২ বছর পর্যন্ত, আর গুরুতর অপরাধের মিথ্যা অভিযোগে ৭ বছর পর্যন্ত জেল হতে পারে।
        </p>
      )}
    </section>
  );

  const todo = (
    <div className="todo">
      <section id="steps">
        <h2>এখন কী করবেন</h2>
        <div className="progress" role="img" aria-label={`${bn(steps.length)}টার মধ্যে ${bn(doneSteps)}টা হয়েছে`}>
          <span style={{ transform: `scaleX(${doneSteps / steps.length})` }} />
        </div>
        <ol className="ticks">{steps.map((s) => tick(s.title, s.body))}</ol>
        {letter && (
          <Link prefetch={false} href="/gd" className="secondary" onClick={() => { memory.letter = { kind: letter, story: state.story }; }}>
            {LETTERS.find((l) => l.id === letter)!.label} লিখে নিন
          </Link>
        )}
      </section>
      {deadlines.length > 0 && (
        <section id="time">
          <h2>সময় কত আছে</h2>
          {deadlines.map((d) => <DeadlineRow key={d.label} deadline={d} />)}
        </section>
      )}
      <section id="proof">
        <h2>{topic.headings?.evidence ?? "যা যা রেখে দেবেন"}</h2>
        <ul className="ticks">{evidence.map((e) => tick(e.text))}</ul>
      </section>
      <section>
        <button type="button" className="secondary" onClick={makePaper}>উকিলকে দেখানোর কাগজ</button>
        <p className="small">উত্তর, ধারা আর কী কী বাকি, সব এক পাতায়। কপি বা প্রিন্ট করা যায়।</p>
      </section>
    </div>
  );

  // সংখ্যা আর "টা" যেন দুই লাইনে না ভাঙে।
  const [, before, unit, after] = heading.match(/^(.*)\{n\}(\S*)(.*)$/)!;
  return (
    <>
      <div className="field">
        <div className="wrap">
          {alarm}
          <button type="button" className="back" onClick={() => window.history.back()}>← উত্তর বদলান</button>
          <h1>
            {found.length === 0 ? "এই উত্তরে সরাসরি কোনো ধারা মেলেনি" : <>{before}<span className="nowrap"><span className="count">{bn(found.length)}</span>{unit}</span>{after}</>}
          </h1>
          {victim && <p className="lead">কোন ধারা শেষ পর্যন্ত লাগবে তা ঠিক করে পুলিশ ও আদালত, প্রমাণ দেখে।</p>}
        </div>
      </div>
      <nav className="jump" aria-label="এই পাতায়">
        <div className="wrap">
          {found.length > 0 && <a href="#laws">ধারা <b>{bn(found.length)}</b></a>}
          <a href="#steps">করণীয় <b>{bn(steps.length)}</b></a>
          {deadlines.length > 0 && <a href="#time">সময় <b>{bn(deadlines.length)}</b></a>}
          <a href="#proof">প্রমাণ <b>{bn(evidence.length)}</b></a>
        </div>
      </nav>
      <div className="wrap notes">
        {notes.filter((n) => n.urgent).map((n) => <p key={n.text} className="alarm">{n.text}</p>)}
        {notes.filter((n) => !n.urgent && n.first).map(showNote)}
        {notes.filter((n) => !n.urgent && !n.first).map(showNote)}
      </div>
      {/* মামলা বা পুলিশের সামনে আগে জানা দরকার কী করতে হবে, আইন তার পরে। */}
      <div className={victim ? "wrap split" : "wrap split todo-first"}>
        {victim ? <>{laws}{todo}</> : <>{todo}{laws}</>}
      </div>
      <div className="wrap end">
        <button type="button" className="secondary" onClick={restart}>সব মুছে নতুন করে শুরু করুন</button>
      </div>

      <dialog ref={dialog} className="paper" aria-label="উকিলকে দেখানোর কাগজ">
        <pre className="letter" tabIndex={0}>{paper}</pre>
        <div className="actions">
          <button type="button" className="primary" onClick={async () => {
            try { await navigator.clipboard.writeText(paper); setCopied("কপি হয়েছে।"); } catch { setCopied("কপি করা যায়নি। লেখাটা চেপে ধরে কপি করুন।"); }
          }}>কপি করুন</button>
          <button type="button" className="secondary" onClick={() => window.print()}>প্রিন্ট করুন</button>
          <button type="button" className="secondary" onClick={() => dialog.current?.close()}>বন্ধ করুন</button>
        </div>
        <p className="message" role="status">{copied}</p>
      </dialog>
    </>
  );
}
