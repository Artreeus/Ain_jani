"use client";

import Link from "next/link";
import { useState } from "react";
import { maxText } from "@/lib/punish";
import { isMore, nextCrime, type Crime } from "@/lib/saja";
import { Dhara, SectionNumber } from "./Dhara";
import { Page } from "./Page";
import { Ruler } from "./Punish";
import { ShareCard } from "./ShareCard";

const bn = (n: number) => n.toLocaleString("bn-BD");

/** বাঁ দিকের সাজা জানা, ডান দিকেরটা আন্দাজ। ঠিক হলে ডানেরটা বাঁয়ে আসে, খেলা চলে। */
export function SajaGame({ crimes }: { crimes: Crime[] }) {
  const [known, setKnown] = useState(crimes[0]);
  const [asked, setAsked] = useState(crimes[1]);
  const [used, setUsed] = useState(() => new Set(crimes.slice(0, 2).map((c) => c.id)));
  const [guess, setGuess] = useState<"more" | "less" | null>(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);

  if (!known || !asked) {
    return <Page title="কার সাজা বেশি?"><p>এই লেখাগুলো এখনো যাচাই শেষ হয়নি।</p></Page>;
  }
  const truth = isMore(asked, known) ? "more" : "less";
  const right = guess === truth;

  function answer(value: "more" | "less") {
    setGuess(value);
    if (value !== truth) return;
    setStreak(streak + 1);
    setBest(Math.max(best, streak + 1));
  }
  function go() {
    const from = right ? asked! : known!;
    // সব দেখা হয়ে গেলে তালিকাটা আবার শুরু হয়।
    const seen = right ? used : new Set([from.id]);
    const next = nextCrime(crimes, from, seen) ?? nextCrime(crimes, from, new Set([from.id]))!;
    if (!right) setStreak(0);
    setKnown(from);
    setAsked(next);
    setUsed(new Set([...seen, next.id]));
    setGuess(null);
  }

  return (
    <Page
      className="saja"
      title="কার সাজা বেশি?"
      lead="আইনে সবচেয়ে বড় সাজা কোনটার? আন্দাজ করুন, স্কেল উত্তর দেবে।"
      aside={<div className="streak"><Dhara value={bn(streak)} /><p>পরপর ঠিক{best > 0 && <span>সেরা {bn(best)}</span>}</p></div>}
    >
      <div className="versus">
        <article key={known.id} className="crime">
          <p className="small"><SectionNumber number={known.number} /> {known.law}</p>
          <h2>{known.title}</h2>
          <Ruler max={known.max} />
          <p>সর্বোচ্চ <b>{maxText(known.max)}</b></p>
        </article>
        <article key={asked.id} className={guess ? (right ? "crime asked right" : "crime asked wrong") : "crime asked"}>
          <p className="small"><SectionNumber number={asked.number} /> {asked.law}</p>
          <h2>{asked.title}</h2>
          {guess ? (
            <div role="status">
              <Ruler max={asked.max} />
              <p><mark>{right ? "ঠিক ধরেছেন" : "এবার হলো না"}</mark> সর্বোচ্চ <b>{maxText(asked.max)}</b></p>
              <p className="small">{asked.punishment}। <Link prefetch={false} href={`/ain/${asked.id}`}>পুরো ধারা</Link></p>
            </div>
          ) : <p>আগেরটার চেয়ে সাজা বেশি, না কম?</p>}
          <div className="actions">
            {guess
              ? <button type="button" className="primary" autoFocus onClick={go}>{right ? "পরেরটা" : "আবার শুরু"}</button>
              : <><button type="button" className="secondary" onClick={() => answer("more")}>বেশি</button><button type="button" className="secondary" onClick={() => answer("less")}>কম</button></>}
            {guess && !right && streak > 0 && (
              <ShareCard number={bn(streak)} title="টা পরপর ঠিক ধরেছি" line="কার সাজা বেশি? আপনি কয়টা পারবেন?" law="আইন জানি" path="/jano/saja" label="ফল শেয়ার করুন" />
            )}
          </div>
        </article>
      </div>
      <p className="small">এখানে শুধু জেলের সর্বোচ্চ মেয়াদ মেলানো হয়। আসল সাজা আদালত ঘটনা দেখে ঠিক করেন, আর জরিমানা আলাদা।</p>
    </Page>
  );
}
