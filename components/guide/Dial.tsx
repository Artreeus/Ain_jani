"use client";

import { useState } from "react";
import { maxText, place } from "@/lib/punish";
import { matches } from "@/lib/rules";
import type { Answers, LawCard } from "@/lib/types";
import { Dhara, SectionNumber } from "../Dhara";
import { conditionText, type useStory } from "../useStory";

/** লেখা শুরুর আগে যেগুলো ঘোরানো যায়। প্রথমটা সবাই চেনে। */
const FAMOUS = ["pc-420", "crpc-54", "pc-97", "con-60", "pc-323", "rta-92", "pc-506-1", "rent-10", "pc-354", "ni-138"];
/** হিরোতে এর বেশি নম্বর একসাথে দেখালে ভিড় লাগে; বাকিগুলো পরের ধাপে। */
const SHOWN = 8;
const bn = (n: number) => n.toLocaleString("bn-BD");

type Props = { story: ReturnType<typeof useStory<LawCard>>; sections: LawCard[]; open: (id: string, answers: Answers) => void };

/** লেখা না থাকলে চেনা নম্বর ঘোরানো যায়। লেখা থাকলে যে ধারাগুলো মিলতে পারে সেগুলো, আর উত্তর দিলে চোখের সামনে নম্বর বদলায়। */
export function Dial({ story, sections, open }: Props) {
  return story.topic && story.numbers.length ? <Live key={story.topic.id} story={story} open={open} /> : <Idle sections={sections} />;
}

export function Idle({ sections }: { sections: LawCard[] }) {
  const [turn, setTurn] = useState(0);
  const famous = FAMOUS.flatMap((id) => sections.find((s) => s.id === id) ?? []);
  const section = famous[turn % (famous.length || 1)];
  if (!section) return null;
  const next = () => setTurn(turn + 1);
  return (
    <aside className="dial">
      <p className="dial-label">{turn === 0 ? "এই নম্বরটা সবাই চেনে" : section.law}</p>
      <button type="button" className="dial-number" onClick={next} aria-label={`ধারা ${section.number}। পরের নম্বর দেখুন`}><Dhara value={section.number} /></button>
      <div className="dial-text" role="status" key={section.id}>
        <p><strong>{section.title}</strong></p>
        <p>{turn === 0 ? "বাকিগুলো কী বলে?" : section.punishment ?? section.meaning}</p>
      </div>
      <button type="button" className="secondary" onClick={next}>নম্বর ঘোরান</button>
    </aside>
  );
}

function Live({ story, open }: Omit<Props, "sections">) {
  const { topic, numbers, question, answers, others } = story;
  const [picked, setPicked] = useState<string | null>(null);
  const at = Math.max(0, numbers.findIndex((n) => n.section === picked));
  const now = numbers[at]!;
  const { law, rule, fits } = now;
  // ৫০৬-এর দুই ভাগের মতো একই আইনের একই নম্বর একবারই দেখানো হয়।
  const reel = numbers.filter((n, i) => n === now || !numbers.some((m, j) => m.law.number === n.law.number && m.law.law === n.law.law && (m === now || j < i)));
  const urgent = topic!.notes.find((n) => n.urgent && matches(n.when, answers));

  return (
    <aside className="dial live">
      <p className="dial-label">
        মনে হচ্ছে: <strong>{topic!.title}</strong>
        {others.length > 0 && <span className="dial-others">নাকি {others.map((t) => <button key={t.id} type="button" className="link" onClick={() => story.choose(t.id)}>{t.title}</button>)}</span>}
      </p>
      {urgent && <p className="alarm" role="alert">{urgent.text}</p>}
      <button type="button" className={fits ? "dial-number" : "dial-number unsure"} onClick={() => setPicked(numbers[(at + 1) % numbers.length]!.section)} aria-label={`ধারা ${law.number}। পরের নম্বর দেখুন`}>
        <Dhara value={law.number} />
      </button>
      <div className="reel" role="group" aria-label="যে নম্বরগুলো লাগতে পারে">
        {reel.slice(0, SHOWN).map((n) => (
          <button key={n.section} type="button" className={n.fits ? "fits" : undefined} aria-pressed={n === now} onClick={() => setPicked(n.section)}>
            <SectionNumber number={n.law.number} />
          </button>
        ))}
        {reel.length > SHOWN && <span>আরও {bn(reel.length - SHOWN)}টা</span>}
      </div>
      <div className="dial-text" role="status" key={law.id}>
        <p><strong>{law.title}</strong></p>
        <p>{fits ? rule.why : `লাগবে, যদি: ${conditionText(now)}`}</p>
        {law.max !== undefined && <p className="mini"><i style={{ width: `${place(law.max)}%` }} />সর্বোচ্চ {maxText(law.max)}</p>}
      </div>
      {question && (
        <div className="dial-ask" key={question.id} role="group" aria-label={question.text}>
          <p>{question.text}</p>
          {question.options.map((o) => (
            <button key={o.id} type="button" onClick={() => { setPicked(null); story.answer(question.id, [o.id]); }}>{o.label}</button>
          ))}
        </div>
      )}
      {!question && <button type="button" className="primary" onClick={() => open(topic!.id, answers)}>এখন কী করবেন, দেখুন</button>}
    </aside>
  );
}
