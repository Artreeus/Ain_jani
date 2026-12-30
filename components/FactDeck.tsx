"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Fact, Reviewed } from "@/lib/types";
import { Stamp } from "./Stamp";

const bn = (n: number) => n.toLocaleString("bn-BD");
const FAR = 90;

/** কার্ড ডানে টানলে "সত্যি", বামে টানলে "ভুল"। বোতামেও একই কাজ হয়। */
export function FactDeck({ facts }: { facts: Reviewed<Fact>[] }) {
  const [order, setOrder] = useState(facts);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [score, setScore] = useState<boolean[]>([]);
  const [status, setStatus] = useState("");
  const card = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);

  useEffect(() => {
    // শেয়ার করা লিংকে যে কথাটা থাকে সেটা আগে আসে।
    const asked = facts.find((f) => f.id === window.location.hash.slice(1));
    if (asked) setOrder([asked, ...facts.filter((f) => f !== asked)]);
  }, [facts]);

  const fact = order[at];

  function move(dx: number) {
    card.current?.style.setProperty("--dx", String(dx));
  }
  function answer(value: boolean) {
    if (!fact || picked !== null) return;
    setPicked(value);
    setScore([...score, value === fact.truth]);
    move(0);
  }
  function next() {
    setPicked(null);
    setStatus("");
    setAt(at + 1);
  }
  async function share() {
    if (!fact) return;
    const text = `"${fact.claim}"\n${fact.truth ? "সত্যি।" : "ভুল।"} ${fact.answer}`;
    const url = `${window.location.origin}/jano#${fact.id}`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setStatus("কপি হয়েছে, এখন যেকোনো জায়গায় পেস্ট করুন।");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setStatus("শেয়ার করা যায়নি।");
    }
  }

  const right = score.filter(Boolean).length;
  if (!fact) {
    return (
      <div className="deck">
        <div className="fact end-card">
          <h2>{bn(score.length)}টার মধ্যে {bn(right)}টা ঠিক</h2>
          <p>{right === score.length ? "সবগুলো! আপনি অন্যদের বোঝাতে পারবেন।" : "যেগুলো ভুল হয়েছে সেগুলোই বেশির ভাগ মানুষ ভুল জানে।"}</p>
          <button type="button" className="primary" onClick={() => { setAt(0); setScore([]); setPicked(null); }}>আবার খেলুন</button>
        </div>
      </div>
    );
  }

  return (
    <div className="beside">
     <div className="quiz">
      <div className="score" role="img" aria-label={`${bn(order.length)}টার মধ্যে ${bn(score.length)}টা হয়েছে, ${bn(right)}টা ঠিক`}>
        {order.map((f, i) => <span key={f.id} className={i >= score.length ? undefined : score[i] ? "right" : "wrong"} />)}
      </div>
      <div className="deck" data-left={Math.min(2, order.length - at - 1)}>
        <div
          key={fact.id}
          ref={card}
          className={picked === null ? "fact" : "fact turned"}
          onPointerDown={(e) => {
            if (picked !== null || !e.isPrimary) return;
            start.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.classList.add("held");
          }}
          onPointerMove={(e) => { if (start.current !== null) move(e.clientX - start.current); }}
          onPointerUp={(e) => {
            if (start.current === null) return;
            const dx = e.clientX - start.current;
            start.current = null;
            e.currentTarget.classList.remove("held");
            if (Math.abs(dx) > FAR) answer(dx > 0);
            else move(0);
          }}
          onPointerCancel={(e) => { start.current = null; e.currentTarget.classList.remove("held"); move(0); }}
        >
          {picked === null ? (
            <>
              <span className="edge no" aria-hidden="true">ভুল</span>
              <span className="edge yes" aria-hidden="true">সত্যি</span>
              <h2>{fact.claim}</h2>
              <p className="small">কার্ডটা ডানে টানুন সত্যি হলে, বামে টানুন ভুল হলে।</p>
            </>
          ) : (
            <div role="status">
              <p className="verdict"><mark>{fact.truth ? "সত্যি" : "ভুল"}</mark> <span>{picked === fact.truth ? "ঠিক ধরেছেন" : "ধরতে পারেননি"}</span></p>
              <p className="claim">{fact.claim}</p>
              <p>{fact.answer}</p>
              <p className="links">
                {fact.section && <Link prefetch={false} href={`/ain/${fact.section}`}>ধারাটা দেখুন</Link>}
                <button type="button" className="link" onClick={share}>শেয়ার করুন</button>
              </p>
              {status && <p className="message">{status}</p>}
              <Stamp review={fact.review} />
            </div>
          )}
        </div>
      </div>
      <div className="deck-buttons">
        {picked === null ? (
          <>
            <button type="button" className="secondary" onClick={() => answer(false)}>ভুল</button>
            <button type="button" className="secondary" onClick={() => answer(true)}>সত্যি</button>
          </>
        ) : (
          <button type="button" className="primary" onClick={next}>{at + 1 < order.length ? "পরের কথা" : "ফল দেখুন"}</button>
        )}
      </div>
     </div>
     <section className={score.length > 0 ? "known" : "known none"}>
       <h2>যা জানা হলো</h2>
       {score.length === 0 ? <p>উত্তর দিলে কথাগুলো এখানে জমবে।</p> : (
         <ul>
           {order.slice(0, score.length).map((f, i) => (
             <li key={f.id}><mark>{f.truth ? "সত্যি" : "ভুল"}</mark> <span>{f.claim}</span>{!score[i] && <small>ধরতে পারেননি</small>}</li>
           )).reverse()}
         </ul>
       )}
     </section>
    </div>
  );
}
