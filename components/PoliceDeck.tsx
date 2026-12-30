"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PoliceCard, Reviewed, Section } from "@/lib/types";
import { Speak } from "./Speak";
import { Stamp } from "./Stamp";
import { TopicLink } from "./TopicLink";

type Card = Reviewed<PoliceCard> & { hasTopic: boolean; laws: Pick<Section, "id" | "law" | "number">[] };
const bn = (n: number) => n.toLocaleString("bn-BD");

export function PoliceDeck({ cards }: { cards: Card[] }) {
  const [id, setId] = useState(cards[0]!.id);
  useEffect(() => {
    const read = () => { const asked = window.location.hash.slice(1); if (cards.some((c) => c.id === asked)) setId(asked); };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [cards]);
  const card = cards.find((c) => c.id === id) ?? cards[0]!;

  return (
    <div className="police">
      <div className="situations" role="group" aria-label="এখন কী হচ্ছে">
        {cards.map((c) => (
          <button key={c.id} type="button" aria-pressed={c.id === card.id} onClick={() => setId(c.id)}>{c.title}</button>
        ))}
      </div>
      <section key={card.id} className="card" aria-live="polite">
        <h2>{card.title}</h2>
        <ol>{card.lines.map((line, i) => <li key={line} style={{ "--i": i } as React.CSSProperties}><span>{line}</span></li>)}</ol>
        {card.id === "card-arrest" && <Clock />}
        <p className="small">
          আইন:{" "}
          {card.laws.map((s, i) => (
            <span key={s.id}>{i > 0 && "; "}<Link prefetch={false} href={`/ain/${s.id}`}>{s.law}, {s.number}</Link></span>
          ))}
        </p>
        <div className="actions">
          {card.hasTopic && <TopicLink id={card.topic} className="secondary">কয়েকটা প্রশ্নে বিস্তারিত দেখুন</TopicLink>}
          <Speak text={[card.title, ...card.lines].join("। ")} />
        </div>
        <div><Stamp review={card.review} /></div>
      </section>
    </div>
  );
}

/** গ্রেপ্তারের পর ২৪ ঘণ্টার হিসাব (যাতায়াতের সময় বাদে)। */
function Clock() {
  const [hours, setHours] = useState(6);
  const left = 24 - hours;
  return (
    <div className={left > 0 ? "clock" : "clock over"}>
      <label htmlFor="hours">ধরার পর কত ঘণ্টা হলো? <b>{bn(hours)}</b></label>
      <input id="hours" type="range" min={0} max={36} value={hours} onChange={(e) => setHours(Number(e.target.value))} style={{ "--at": `${(hours / 36) * 100}%` } as React.CSSProperties} />
      <p role="status">
        {left > 0
          ? <>আদালতে তোলার আর <strong>{bn(left)} ঘণ্টা</strong> বাকি। এর মধ্যেই পরিবারকেও জানাতে হবে।{hours >= 12 ? " ১২ ঘণ্টা হয়ে গেছে, এখনো উকিল বা আত্মীয়ের সাথে দেখা করতে না দিলে কারণ জিজ্ঞেস করুন।" : " উকিল বা আত্মীয়ের সাথে দেখা ১২ ঘণ্টার মধ্যে করানোর কথা।"}</>
          : <><strong>২৪ ঘণ্টা পেরিয়ে গেছে।</strong> পথের সময় বাদ দিয়েও বেশি হলে আটক রাখা বেআইনি। এখনই উকিল বা ১৬৬৯৯।</>}
      </p>
    </div>
  );
}
