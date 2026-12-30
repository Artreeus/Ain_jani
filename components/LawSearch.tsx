"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { LETTERS, lettersFor } from "@/lib/letter";
import { memory, WIPE } from "@/lib/memory";
import { coversNumber } from "@/lib/number";
import { maxText, place } from "@/lib/punish";
import { normalize, search } from "@/lib/search";
import { nearSections } from "@/lib/story";
import type { Answers, LawCard, Topic } from "@/lib/types";
import { Dhara, SectionNumber } from "./Dhara";
import { Facts } from "./Facts";
import { Dial } from "./guide/Dial";
import { Khata } from "./Khata";
import { Page } from "./Page";
import { useFlip } from "./useFlip";
import { conditionText, useStory, type StoryNumber } from "./useStory";

type Props = { sections: LawCard[]; topics: Topic[] };

const FILTERS: { id: string; label: string; test: (s: LawCard) => boolean }[] = [
  { id: "right", label: "আমার অধিকার", test: (s) => s.kind === "right" },
  { id: "nobail", label: "জামিন আদালতের হাতে", test: (s) => s.procedure?.bail === false || s.procedure?.bail === "part" },
  { id: "arrest", label: "ওয়ারেন্ট ছাড়াই গ্রেপ্তার", test: (s) => !!s.procedure?.arrest },
  { id: "settle", label: "আপস করা যায়", test: (s) => s.procedure?.settle !== undefined && s.procedure.settle !== "no" },
  { id: "heavy", label: "যাবজ্জীবন বা তার বেশি", test: (s) => s.max === "life" || s.max === "death" },
];
const EXAMPLES = ["রড দিয়ে পিটিয়ে হাত ভেঙে দিছে", "পাশের বাসার লোক জমি দখল করছে", "ছবি ছেড়ে দিবে বলে টাকা চাইছে", "৫০৬"];
/** নম্বর খুঁজতে গিয়ে যে শব্দগুলো মানুষ সাথে লেখে */
const FILLER = /^(ধার|dhar|section|sec|নম্বর|নাম্বার|no\.?$|number)/;
const MORE = 4;
const bn = (n: number) => n.toLocaleString("bn-BD");

// খোঁজা হয় ফোনের ভেতরেই; কী লিখছেন তা কোথাও যায় না।
export function LawSearch({ sections, topics }: Props) {
  const router = useRouter();
  const [text, setText] = useState(() => memory.law?.text ?? "");
  const story = useStory(text, topics, sections, memory.law);
  const later = useDeferredValue(text);

  useEffect(() => {
    memory.law = text ? story.state : null;
  });
  useEffect(() => {
    const wipe = () => flushSync(() => setText(""));
    window.addEventListener(WIPE, wipe);
    return () => window.removeEventListener(WIPE, wipe);
  }, []);

  const words = normalize(later).split(/\s+/).filter((w) => w && !FILLER.test(w));
  const typed = words.length <= 2 ? words.join(" ").match(/[০-৯]{1,3}/)?.[0] : undefined;
  const asNumber = typed !== undefined && !story.topic;
  const asStory = story.topic !== undefined && story.numbers.length > 0;
  const active = words.length > 0;
  const found = active ? search(sections, words.join(" "), (s) => [s.law, s.number, s.title, s.meaning].join(" ")) : sections;
  const exact = asNumber ? sections.filter((s) => coversNumber(s.number, typed)).sort((a, b) => Number(b.number === typed) - Number(a.number === typed)) : [];
  const near = active && !asStory && !asNumber && found.length === 0 ? nearSections(later, sections, (s) => s) : [];

  const open = (topicId: string, answers: Answers) => {
    memory.open = { topicId, answers, story: text };
    router.push("/");
  };

  return (
    <Page
      className="law-search"
      title="কোন ধারায় পড়ে?"
      lead="যা হয়েছে নিজের ভাষায় লিখুন, ধারার নম্বর বেরিয়ে আসবে। নম্বর জানা থাকলে শুধু নম্বরটা লিখুন।"
      top={
          <div className="seek">
            <Khata
              id="search" label="কী হয়েছে, বা ধারার নম্বর" value={text} onChange={setText} words={story.words}
              placeholder="যেমন: ছাদে ডেকে নিয়ে কয়েকজন মিলে মারছে, ফোনও নিয়ে গেছে" describedBy="law-privacy" examples={EXAMPLES}
            />
            <div className="send">
              {text && <button type="button" className="secondary" onClick={() => { setText(""); document.getElementById("search")?.focus(); }}>মুছে নতুন করে লিখুন</button>}
              <p id="law-privacy" className="small">লেখাটা আপনার ফোনেই থাকে, কোথাও যায় না।</p>
            </div>
          </div>
      }
      aside={asNumber ? (
            <aside className="dial">
              <p className="dial-label">{exact[0]?.law ?? "এই নম্বর আমাদের তালিকায় নেই"}</p>
              <div className="dial-number"><Dhara value={exact[0]?.number ?? typed} /></div>
              <div className="dial-text" role="status" key={exact[0]?.id ?? typed}>
                {exact[0] ? (
                  <>
                    <p><strong>{exact[0].title}</strong></p>
                    <p>{exact[0].meaning}</p>
                    <Link className="secondary" prefetch={false} href={`/ain/${exact[0].id}`}>শাস্তি আর জামিন দেখুন</Link>
                  </>
                ) : <p>নম্বরটা কোন আইনের সেটা দেখুন, আর সাথে কী হয়েছে লিখে দেখুন।</p>}
              </div>
            </aside>
          ) : <Dial story={story} sections={sections} open={open} />}
      after={asStory && <Facts facts={story.facts} forget={(q) => story.answer(q, [])} />}
    >
      {asStory && <Numbers key={story.topic!.id} text={text} story={story} open={open} />}
      {active && !asStory && !asNumber && found.length === 0 && (
        <section className="lost">
          <h2>{near.length ? "ঠিক ধরতে পারিনি, এগুলো কাছাকাছি" : "এই কথায় কিছু মেলেনি"}</h2>
          <p>আরেকটু খুলে লিখুন: কে, কী করেছে, কী দিয়ে, কী ক্ষতি হয়েছে। বা <Link prefetch={false} href="/">শুরুর পাতায়</Link> ঘটনার তালিকা থেকে বেছে নিন।</p>
          {near.length > 0 && <ul className="rows">{near.map((s) => <Row key={s.id} law={s} showLaw />)}</ul>}
        </section>
      )}
      {(!asStory || words.length < 3) && found.length > 0 && (
        <Index
          key={active ? "found" : "all"}
          sections={exact.length ? [...exact, ...found.filter((s) => !exact.includes(s))] : asStory ? found.filter((s) => !story.numbers.some((n) => n.section === s.id)) : found}
          title={asNumber ? "এই নম্বর যেখানে আছে" : active ? `"${later.trim()}" কথাটা আছে যেগুলোতে` : "সব ধারা"}
          open={!active}
        />
      )}
    </Page>
  );
}

function Row({ law, showLaw, children, unsure, flip }: { law: LawCard; showLaw?: boolean; children?: React.ReactNode; unsure?: boolean; flip?: boolean }) {
  return (
    <li data-flip={flip ? law.id : undefined} className={unsure ? "unsure" : undefined}>
      <Link href={`/ain/${law.id}`} prefetch={false}>
        <SectionNumber number={law.number} />
        <span className="law-title">{law.title}{showLaw && <small>{law.law}</small>}{children}</span>
        {law.kind === "right"
          ? <span className="mini right">অধিকার</span>
          : law.max !== undefined && <span className="mini"><i style={{ width: `${place(law.max)}%` }} />{maxText(law.max)}</span>}
      </Link>
    </li>
  );
}

/** লেখা থেকে পাওয়া নম্বরগুলো: আগে যেগুলো মেলে, পরে যেগুলো আরও কিছু জানলে মিলতে পারে। */
function Numbers({ text, story, open }: { text: string; story: ReturnType<typeof useStory<LawCard>>; open: (id: string, answers: Answers) => void }) {
  const { numbers, topic, answers } = story;
  const [all, setAll] = useState(false);
  const letter = lettersFor(topic!, answers)[0];
  const [status, setStatus] = useState("");
  const list = useFlip<HTMLDivElement>();
  const fits = numbers.filter((n) => n.fits);
  const rest = numbers.filter((n) => !n.fits);
  const line = (n: StoryNumber<LawCard>) => `${n.law.law}, ধারা ${n.law.number}: ${n.law.title}`;

  async function copy() {
    const lines = [
      `ঘটনা: ${text.trim()}`, "",
      ...(fits.length ? ["যে ধারাগুলো মেলে:", ...fits.map(line)] : []),
      ...(rest.length ? ["", "আরও জানলে লাগতে পারে:", ...rest.map(line)] : []),
      "", "আইন জানি সাইট থেকে। কোন ধারা লাগবে তা ঠিক করে পুলিশ আর আদালত।",
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setStatus("কপি হয়েছে।");
    } catch {
      setStatus("কপি করা যায়নি।");
    }
  }

  return (
    <div className="numbers" ref={list}>
        {fits.length > 0 && (
          <section>
            <h2>{bn(fits.length)}টা ধারা মেলে</h2>
            <ul className="rows">
              {fits.map((n) => <Row key={n.section} law={n.law} showLaw flip><span className="why">{n.rule.level === "maybe" ? "লাগতে পারে। " : ""}{n.rule.why}</span></Row>)}
            </ul>
          </section>
        )}
        {rest.length > 0 && (
          <section>
            <h2>{fits.length ? "আরও কিছু জানলে এগুলোও লাগতে পারে" : "কোনটা লাগবে, সেটা উত্তরের ওপর"}</h2>
            <ul className="rows">
              {(all ? rest : rest.slice(0, MORE)).map((n) => <Row key={n.section} law={n.law} showLaw unsure flip><span className="why">যদি: {conditionText(n)}</span></Row>)}
            </ul>
            {rest.length > MORE && <button type="button" className="link" onClick={() => setAll(!all)}>{all ? "কম দেখুন" : `আরও ${bn(rest.length - MORE)}টা দেখুন`}</button>}
          </section>
        )}
        <div className="actions">
          <button type="button" className="primary" onClick={() => open(topic!.id, answers)}>এখন কী করবেন, দেখুন</button>
          {letter && (
            <Link prefetch={false} href="/gd" className="secondary" onClick={() => { memory.letter = { kind: letter, story: text }; }}>{LETTERS.find((l) => l.id === letter)!.label} লিখুন</Link>
          )}
          <button type="button" className="secondary" onClick={copy}>নম্বরগুলো কপি করুন</button>
        </div>
        <p className="message" role="status">{status}</p>
        <p className="small">এটা লেখা মিলিয়ে করা আন্দাজ, রায় না। কোন ধারা লাগবে তা ঠিক করে পুলিশ আর আদালত।</p>
    </div>
  );
}

function Index({ sections, title, open }: { sections: LawCard[]; title: string; open: boolean }) {
  const [filter, setFilter] = useState<string | null>(null);
  const [law, setLaw] = useState<string | null>(null);
  const laws = [...new Set(sections.map((s) => s.law))];
  const test = FILTERS.find((f) => f.id === filter)?.test;
  const list = sections.filter((s) => (!test || test(s)) && (!law || s.law === law));

  return (
    <section className="law-index">
      <h2>{title}</h2>
      {open && (
        <>
          <div className="chips" role="group" aria-label="বাছাই">
            {FILTERS.map((f) => (
              <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(filter === f.id ? null : f.id)}>{f.label}</button>
            ))}
          </div>
          <div className="pick-law">
            <label htmlFor="law">কোন আইন</label>
            <select id="law" value={law ?? ""} onChange={(e) => setLaw(e.target.value || null)}>
              <option value="">সব আইন ({bn(laws.length)}টা)</option>
              {laws.map((l) => <option key={l} value={l}>{l} ({bn(sections.filter((s) => s.law === l).length)})</option>)}
            </select>
          </div>
        </>
      )}
      <p className="small" role="status">{bn(list.length)}টা ধারা</p>
      {[...new Set(list.map((s) => s.law))].map((name) => (
        <section key={name} className="law-group">
          <h3>{name}</h3>
          <ul className="rows">{list.filter((s) => s.law === name).map((s) => <Row key={s.id} law={s} />)}</ul>
        </section>
      ))}
      {list.length === 0 && <p>এই বাছাইয়ে কিছু নেই।</p>}
    </section>
  );
}
