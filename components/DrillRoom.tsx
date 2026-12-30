"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Drill, Reviewed, Section } from "@/lib/types";
import { Page } from "./Page";
import { Speak } from "./Speak";
import { Stamp } from "./Stamp";
import { TopicLink } from "./TopicLink";

type Room = Reviewed<Drill> & { hasTopic: boolean };
type Laws = Pick<Section, "id" | "number" | "title">[];
const bn = (n: number) => n.toLocaleString("bn-BD");
const VERDICT = ["এতে বিপদ বাড়ে", "চলে, তবে আরও ভালো হয়", "ঠিক কথা"];

/** পুলিশের কথা আসে, আপনি উত্তর বাছেন, সাথে সাথে বোঝা যায় পরিস্থিতি ঠান্ডা হলো না গরম। */
export function DrillRoom({ drills, laws }: { drills: Room[]; laws: Laws }) {
  const [id, setId] = useState<string | null>(null);
  const [picks, setPicks] = useState<number[]>([]);
  // উত্তর দেওয়ার পর পরের কথা আসার আগে থামে, যাতে কারণটা পড়া যায়।
  const [seen, setSeen] = useState(1);
  const latest = useRef<HTMLDivElement>(null);
  const drill = drills.find((d) => d.id === id);

  useEffect(() => {
    if (!id) return;
    latest.current?.focus({ preventScroll: true });
    latest.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [id, picks.length, seen]);

  function start(next: string | null) {
    setId(next);
    setPicks([]);
    setSeen(1);
  }

  if (!drill) {
    return (
      <Page key="list" tone="police" title="মহড়া দিন" lead="ভয় পেলে মুখে কথা আসে না। আগে একবার বলে রাখলে আসে।">
        {drills.length === 0 && <p>এই লেখাগুলো এখনো যাচাই শেষ হয়নি। জরুরি হলে লিগ্যাল এইড হেল্পলাইন ১৬৬৯৯।</p>}
        <ul className="scenes">
          {drills.map((d) => (
            <li key={d.id}><button type="button" onClick={() => start(d.id)}><strong>{d.title}</strong><span>{d.hint}</span><q>{d.turns[0]!.say}</q></button></li>
          ))}
        </ul>
        <p className="small">সত্যিকারের ঘটনায় সবাই এক রকম কথা বলে না। এখানে শিখবেন কোন কথাটা বলা আপনার অধিকার, আর কোনটায় বিপদ বাড়ে।</p>
      </Page>
    );
  }

  const chosen = picks.map((p, i) => drill.turns[i]!.options[p]!);
  const heat = chosen.reduce((h, o) => Math.min(3, Math.max(0, h + (o.good === 2 ? -1 : o.good === 1 ? 0 : 2))), 1);
  const over = seen > drill.turns.length;
  const points = chosen.reduce((sum, o) => sum + o.good, 0);
  const next = drills[(drills.indexOf(drill) + 1) % drills.length]!;

  return (
    <Page
      key={drill.id}
      tone="police"
      title={drill.title}
      lead={drill.scene}
    >
      <div className="drill-room">
      <Mood heat={heat} />
      <div className="drill">
        <button type="button" className="back" onClick={() => start(null)}>← অন্য ঘটনা</button>
        {drill.turns.slice(0, seen).map((turn, i) => {
          const pick = chosen[i];
          const last = i === Math.min(seen, drill.turns.length) - 1;
          const best = turn.options.find((o) => o.good === 2)!;
          const law = laws.find((l) => l.id === pick?.section);
          return (
            <div key={turn.say} className="exchange" ref={last && !over ? latest : undefined} tabIndex={-1}>
              <p className="they"><small>{drill.who}</small>{turn.say}</p>
              {!pick && (
                <div className="replies" role="group" aria-label="আপনি কী বলবেন">
                  <p>আপনি কী বলবেন?</p>
                  {turn.options.map((o, n) => (
                    <button key={o.text} type="button" style={{ "--i": n } as React.CSSProperties} onClick={() => setPicks([...picks, n])}>{o.text}</button>
                  ))}
                </div>
              )}
              {pick && (
                <>
                  <p className="you"><small>আপনি</small>{pick.text}</p>
                  <div className={`verdict-line good-${pick.good}`} role="status">
                    <p><b>{VERDICT[pick.good]}।</b> {pick.why} {law && <Link prefetch={false} href={`/ain/${law.id}`} title={law.title}>ধারা {law.number}</Link>}</p>
                    {pick.good < 2 && <p>বলতে পারতেন: <mark>{best.text}</mark></p>}
                  </div>
                  {last && !over && <button type="button" className="primary" onClick={() => setSeen(seen + 1)}>{seen < drill.turns.length ? "তারপর" : "কেমন হলো দেখুন"}</button>}
                </>
              )}
            </div>
          );
        })}
        {over && (
          <div className="drill-end" ref={latest} tabIndex={-1}>
            <h2>{bn(drill.turns.length * 2)}-এর মধ্যে {bn(points)}</h2>
            <p>{points === drill.turns.length * 2 ? "একদম ঠিক। এই কথাগুলো মুখস্থ থাকুক।" : points >= drill.turns.length ? "ভালোই সামলেছেন। আরেকবার দিলে মুখে বসে যাবে।" : "ভয়ে এমনই হয়। আরেকবার দিন, এখানে ভুল করলে ক্ষতি নেই।"}</p>
            <h3>মুখে রাখুন</h3>
            <ul className="keep">{drill.keep.map((k) => <li key={k}><mark>{k}</mark></li>)}</ul>
            <div className="actions">
              <button type="button" className="primary" onClick={() => start(drill.id)}>আবার দিন</button>
              <button type="button" className="secondary" onClick={() => start(next.id)}>পরেরটা: {next.title}</button>
              {drill.hasTopic && <TopicLink id={drill.topic} className="secondary">সত্যি এমন হয়েছে</TopicLink>}
              <Speak text={drill.keep.join("। ")} />
            </div>
            <Stamp review={drill.review} />
          </div>
        )}
      </div>
      </div>
    </Page>
  );
}

const MOODS = ["ঠান্ডা", "একটু টান", "গরম হচ্ছে", "হাতের বাইরে"];
/** পরিস্থিতির নাড়ি: যত গরম তত উঁচু ঢেউ। */
function Mood({ heat }: { heat: number }) {
  return (
    <div className={`mood heat-${heat}`}>
      <p>পরিস্থিতি: <b key={heat}>{MOODS[heat]}</b></p>
      <svg viewBox="0 0 320 80" preserveAspectRatio="none" aria-hidden="true">
        <path style={{ transform: `scaleY(${[0.06, 0.3, 0.65, 1][heat]})` }} d="M0 40 L30 40 L42 12 L58 68 L72 30 L84 48 L94 40 L130 40 L142 6 L158 74 L172 24 L184 52 L194 40 L230 40 L242 10 L258 70 L272 28 L284 50 L294 40 L320 40" />
      </svg>
    </div>
  );
}
