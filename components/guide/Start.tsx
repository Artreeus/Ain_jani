"use client";

import Link from "next/link";
import { useState, ViewTransition } from "react";
import { search } from "@/lib/search";
import type { Answers, Door, Reviewed, Section, Topic } from "@/lib/types";
import { Facts } from "../Facts";
import { Khata } from "../Khata";
import { useStory } from "../useStory";
import { Dial } from "./Dial";

const DOORS: { id: Door; label: string; hint: string }[] = [
  { id: "victim", label: "আমার সাথে অন্যায় হয়েছে", hint: "মারধর, প্রতারণা, হয়রানি, পাওনা" },
  { id: "accused", label: "আমার নামে অভিযোগ", hint: "মিথ্যা মামলা, সমন, চেকের মামলা" },
  { id: "police", label: "পুলিশ সামনে", hint: "গ্রেপ্তার, তল্লাশি, ট্রাফিক মামলা" },
];
const EXAMPLES = [
  "বাজারে একজন আমাকে থাপ্পড় মারছে, ঠোঁট কেটে গেছে",
  "বাড়িওয়ালা অগ্রিমের টাকা ফেরত দেয় না",
  "স্বামী যৌতুকের জন্য প্রতিদিন মারে",
  "মোবাইল টান দিয়ে নিয়ে গেছে রাস্তায়",
];

const bn = (n: number) => n.toLocaleString("bn-BD");

type Props = {
  topics: Reviewed<Topic>[];
  sections: Reviewed<Section>[];
  door: Door;
  setDoor: (door: Door) => void;
  story: string;
  setStory: (story: string) => void;
  aiReady: boolean;
  aiPrivate: boolean;
  busy: boolean;
  message: string;
  send: () => void;
  open: (id: string, answers?: Answers) => void;
  alarm: React.ReactNode;
};

export function Start(props: Props) {
  const { topics, sections, door, setDoor, story, setStory, open } = props;
  const read = useStory(story, topics, sections);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  const active = query.trim().length > 0;
  const listed = active
    ? search(topics, query, (t) => [t.title, t.short, ...t.keywords].join(" "))
    : topics.filter((t) => t.door === door);
  const groups = [...new Set(listed.map((t) => t.group))];

  return (
    <>
      <div className="field hero">
        <div className="wrap hero-grid">
          <div className="hero-write">
            {props.alarm}
            <h1>কী হয়েছে?</h1>
            <p className="lead">নিজের ভাষায় লিখুন। কোন ধারা লাগতে পারে আর এখন কী করবেন, দুইটাই দেখাব।</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                // AI থাকলে লেখাটা আগে তার কাছে যায়, না থাকলে এখানেই যা বোঝা গেছে সেটা নিয়ে এগোনো।
                if (!props.aiReady && read.topic) open(read.topic.id, read.answers);
                else props.send();
              }}
            >
              <Khata
                id="story" label="ঘটনাটা লিখুন" value={story} onChange={setStory} words={read.words}
                placeholder="কালকে বাজারে একজন আমাকে থাপ্পড় মারছে, ঠোঁট কেটে গেছে" describedBy="privacy" examples={EXAMPLES}
              />
              <div className="send">
                <button type="submit" className="primary" disabled={props.busy}>{props.busy ? "পড়ে দেখছি…" : "এগিয়ে যান"}</button>
                <p id="privacy" className="small">
                  {!props.aiReady
                    ? "লেখাটা আপনার ফোনেই থাকে, কোথাও যায় না।"
                    : props.aiPrivate
                      ? "লেখাটা বোঝার জন্য AI-এর কাছে যায়, কিন্তু কোথাও জমা থাকে না।"
                      : "এটা পরীক্ষামূলক ভার্সন: লেখাটা যে AI-এর কাছে যায় তারা সেটা জমা রাখতে পারে। আসল নাম, ঠিকানা বা সত্যি ঘটনা লিখবেন না।"}
                  {" "}নাম বা ফোন নম্বর লাগবে না।
                </p>
              </div>
              <p className="message" role="status">{props.message}</p>
            </form>
          </div>
          <Dial story={read} sections={sections} open={open} />
          <Facts facts={read.facts} forget={(q) => read.answer(q, [])} />
        </div>
      </div>

      <nav className="shortcuts" aria-label="সরাসরি যান">
        <div className="wrap">
          <Link prefetch={false} href="/kagoj"><b>হাতে মামলার কাগজ?</b><span>ধারা বসান, মানে বুঝুন</span></Link>
          <Link prefetch={false} href="/kagoj#poth"><b>মামলা এখন কোথায়?</b><span>৯ ধাপের পথ, এরপর কী</span></Link>
          <Link prefetch={false} href="/police/mohora"><b>পুলিশের সামনে মহড়া</b><span>কী বলবেন, আগে বলে দেখুন</span></Link>
        </div>
      </nav>

      <div className="doors" role="group" aria-label="আপনার অবস্থা">
        {DOORS.map((d) => (
          <button key={d.id} type="button" className={`door tone-${d.id}`} aria-pressed={!active && door === d.id} onClick={() => { setDoor(d.id); setQuery(""); }}>
            <strong>{d.label}</strong>
            <span>{d.hint}</span>
            <b>{bn(topics.filter((t) => t.door === d.id).length)}টা ঘটনা</b>
          </button>
        ))}
      </div>

      <div className="wrap browse">
        <div className="find">
          <label htmlFor="find">না লিখে খুঁজেও নিতে পারেন</label>
          <input id="find" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="যেমন: বেতন, বাড়িওয়ালা, তালাক" autoComplete="off" />
          {door === "police" && !active && <Link prefetch={false} href="/police">পুলিশ এখনই সামনে? ছোট কার্ডগুলো দেখুন</Link>}
          <p className="small" role="status">{active ? `${bn(listed.length)}টা পাওয়া গেছে` : ""}</p>
        </div>
        <div className="groups" key={active ? "search" : door}>
          {groups.map((group) => (
            <section key={group} className="group">
              <h2>{group}</h2>
              <ul className="topics">
                {listed.filter((t) => t.group === group).map((t) => (
                  <li key={t.id} className={`tone-${t.door}`}>
                    <button type="button" onClick={() => { setPicked(t.id); open(t.id); }}>
                      {picked === t.id
                        ? <ViewTransition name="topic-title" share="morph" default="none"><strong>{t.title}</strong></ViewTransition>
                        : <strong>{t.title}</strong>}
                      <span>{t.short}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {listed.length === 0 && (
            <p>{active ? "এই শব্দে কিছু নেই। ওপরে নিজের ভাষায় লিখে দেখুন।" : "এই অংশের কোনো লেখা এখনো যাচাই শেষ হয়নি।"}</p>
          )}
        </div>
      </div>
    </>
  );
}
