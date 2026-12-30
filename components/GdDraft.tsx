"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { addDays, bnDate, todayInDhaka } from "@/lib/deadline";
import { buildLetter, letterParts, LETTERS, lettersFor, PLACES, type Field, type LetterFields, type LetterKind } from "@/lib/letter";
import { memory, WIPE } from "@/lib/memory";
import type { Topic } from "@/lib/types";
import { Khata } from "./Khata";
import { Page } from "./Page";
import { useStory } from "./useStory";

const EXAMPLES = ["ধারের টাকা ফেরত দেয় না", "ভুয়া আইডি খুলে আমার ছবি দিছে", "পাসপোর্ট অফিসে ঘুষ চাইছে", "তিন মাসের বেতন বাকি"];
/** লিখতে গিয়ে আটকে গেলে এগুলো দিয়ে পরের বাক্য শুরু করা যায় */
const STARTERS = ["প্রথমে ", "তখন সে বলেছে, \"", "আমি বলেছি, \"", "এরপর ", "পাশে ছিল ", "এখন ভয় পাচ্ছি যে "];
const bn = (n: number) => n.toLocaleString("bn-BD");
const find = (id: LetterKind) => LETTERS.find((l) => l.id === id)!;

// সবকিছু ফোনের ভেতরেই থাকে: কোনো অনুরোধ যায় না, কিছু জমা হয় না।
export function GdDraft({ topics }: { topics: Topic[] }) {
  const [picked, setPicked] = useState<LetterKind | null>(() => memory.letter?.kind ?? null);
  const [fields, setFields] = useState<LetterFields>((): LetterFields => {
    const story = memory.letter?.story || memory.guide?.story;
    return story ? { story } : {};
  });
  const [today, setToday] = useState("");
  const [status, setStatus] = useState("");
  const [canShare, setCanShare] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const story = useStory(fields.story ?? "", topics, []);

  const fitting = story.topic ? lettersFor(story.topic, story.answers) : [];
  const kind = picked ?? fitting[0] ?? "gd";
  const letter = find(kind);
  const others = fitting.filter((id) => id !== kind);
  const receiver = letter.to({ f: () => "", has: () => false }).map((line) => line.replace(/^[,\s]+|[,\s]+$/g, "")).filter(Boolean).join(", ") || "যার সাথে বিরোধ তাকে";
  const all = [...letter.what, ...letter.who];
  const parts = letterParts(kind, fields, today && bnDate(today));
  const filled = all.filter((f) => fields[f.key]?.trim()).length;
  const blanks = all.filter((f) => parts.some((p) => p.state === "blank" && p.key === f.key));

  useEffect(() => {
    memory.letter = null;
    // সার্ভার আর ফোনের তারিখ আলাদা হতে পারে, তাই পাতা খোলার পর বসানো।
    setToday(todayInDhaka());
    setCanShare(typeof navigator.share === "function");
    const wipe = () => flushSync(() => { setFields({}); setPicked(null); });
    window.addEventListener(WIPE, wipe);
    return () => window.removeEventListener(WIPE, wipe);
  }, []);

  const pick = (id: LetterKind) => { setPicked(id); setStatus(""); };
  // ঘর ভরা শুরু করলে চিঠির ধরন আর নিজে থেকে বদলায় না।
  const fill = (key: string, value: string) => { setPicked(kind); setFields({ ...fields, [key]: value }); };
  const focus = (key?: string) => form.current?.querySelector<HTMLElement>(`[name="${key}"]`)?.focus();

  const input = ({ key, label, long, type, hint }: Field) => {
    const props = { name: key, id: `f-${key}`, value: fields[key] ?? "", autoComplete: "off", "aria-describedby": hint ? `h-${key}` : undefined };
    return (
      <div className="fill" key={key}>
        <label htmlFor={props.id}>{label}</label>
        {hint && <span className="small" id={`h-${key}`}>{hint}</span>}
        {long
          ? <textarea {...props} rows={5} onChange={(e) => fill(key, e.target.value)} />
          : <input {...props} type={type ?? "text"} onChange={(e) => fill(key, e.target.value)} />}
        {key === "date" && today && !fields.date && (
          <div className="quick">
            {[["আজ", 0], ["গতকাল", -1], ["পরশু", -2]].map(([name, days]) => (
              <button key={name} type="button" onClick={() => fill("date", bnDate(addDays(today, days as number)))}>{name}</button>
            ))}
          </div>
        )}
        {key === "story" && (
          <div className="quick" role="group" aria-label="পরের বাক্য শুরু করুন">
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => { const old = (fields.story ?? "").trimEnd(); fill("story", old ? `${old}${/[।?!"]$/.test(old) ? "" : "।"} ${s}` : s); focus("story"); }}>{s.replace(/[",]/g, "").trim()}…</button>
            ))}
          </div>
        )}
      </div>
    );
  };

  async function copy() {
    try {
      await navigator.clipboard.writeText(buildLetter(kind, fields, bnDate(today)));
      setStatus("কপি হয়েছে।");
    } catch {
      setStatus("কপি করা যায়নি। লেখাটা চেপে ধরে কপি করুন।");
    }
  }

  return (
    <Page
      className="gd"
      title="চিঠিটা লিখে নিন"
      lead="কী হয়েছে লিখুন। কোন চিঠি লাগবে, কাকে দেবেন, দুইটাই তৈরি পাবেন।"
      top={
        <div className="seek">
          <Khata
            id="incident" label="কী হয়েছে" value={fields.story ?? ""} words={story.words} describedBy="gd-privacy" examples={EXAMPLES}
            onChange={(value) => { setFields({ ...fields, story: value }); if (!value.trim()) setPicked(null); }}
            placeholder="যেমন: পাশের বাসার লোক রোজ হুমকি দেয়"
          />
          <p id="gd-privacy" className="small">লেখাটা আপনার ফোনেই থাকে, কোথাও যায় না। কিবোর্ডের মাইকে বলেও লেখা যায়, তবে মাইকের কথা কিবোর্ড কোম্পানির কাছে যেতে পারে।</p>
        </div>
      }
      aside={
        <aside className="envelope">
          <p className="dial-label">{picked ? "এই চিঠি লিখছেন" : fitting.length ? "এই ঘটনায় লাগবে" : "বেশির ভাগ ঘটনায় লাগে"}</p>
          <div className="face" key={kind}>
            <p className="small">বরাবর {receiver}</p>
            <h2>{letter.label}</h2>
            <p>{letter.hint}</p>
          </div>
          <button type="button" className="primary" onClick={() => { pick(kind); focus(all.find((f) => !fields[f.key]?.trim())?.key); }}>এটাই লিখি</button>
          {others.length > 0 && (
            <p className="dial-others">এটাও কাজে লাগতে পারে: {others.map((id) => <button key={id} type="button" className="link" onClick={() => pick(id)}>{find(id).label}</button>)}</p>
          )}
        </aside>
      }
    >
      <section className="kinds">
        <h2>সব চিঠি</h2>
        {PLACES.map((where) => (
          <div key={where} role="group" aria-label={where}>
            <h3>{where}</h3>
            <div className="chips">
              {LETTERS.filter((l) => l.where === where).map((l) => (
                <button key={l.id} type="button" aria-pressed={kind === l.id} title={l.hint} onClick={() => pick(l.id)}>{l.label}</button>
              ))}
            </div>
          </div>
        ))}
      </section>
      <div className="split write">
        <form className="fields" ref={form} onSubmit={(e) => e.preventDefault()}>
          <div>
            <h2>{letter.label}</h2>
            <p>{letter.hint}</p>
          </div>
          {letter.what.map(input)}
          <h2>আপনার পরিচয়</h2>
          <p className="small">এখন না লিখলেও চলবে। ফাঁকা দাগ থাকবে, প্রিন্ট করে হাতে লিখতে পারবেন।</p>
          {letter.who.map(input)}
        </form>
        <div className="sheet-side">
          <div className="filled-bar">
            <div className="days" aria-hidden="true"><span style={{ transform: `scaleX(${filled / all.length})` }} /></div>
            <p>{bn(all.length)}টা ঘরের {bn(filled)}টা ভরা{blanks.length > 0 && <>। পরেরটা: <button type="button" className="link" onClick={() => focus(blanks[0]!.key)}>{blanks[0]!.label}</button></>}</p>
          </div>
          <pre className="letter" tabIndex={0} aria-label="চিঠির খসড়া">
            {parts.map((p, i) =>
              p.state === "fixed" ? p.text
                : p.state === "blank" ? <button key={i} type="button" className="blank" aria-label={`ফাঁকা ঘর: ${all.find((f) => f.key === p.key)?.label}`} onClick={() => focus(p.key)}>{p.text}</button>
                  : <span key={i} className="filled" onClick={() => focus(p.key)}>{p.text}</span>)}
          </pre>
          <div className="actions">
            {canShare && <button type="button" className="primary" onClick={() => { navigator.share({ text: buildLetter(kind, fields, bnDate(today)) }).catch(() => {}); }}>পাঠান</button>}
            <button type="button" className={canShare ? "secondary" : "primary"} onClick={copy}>কপি করুন</button>
            <button type="button" className="secondary" onClick={() => window.print()}>প্রিন্ট বা পিডিএফ</button>
            <button type="button" className="secondary" onClick={() => { setFields({}); setPicked(null); setStatus("সব মুছে দেওয়া হয়েছে।"); }}>সব মুছুন</button>
          </div>
          <p className="message" role="status">{status}</p>
          <h2>পাঠানোর সময়</h2>
          <ul className="plain">
            {letter.send.map((s) => <li key={s}>{s}</li>)}
            {letter.where === PLACES[0] && kind !== "sp" && <li>অনলাইনেও জিডি করা যায়: <a href="https://gd.police.gov.bd" target="_blank" rel="noreferrer">gd.police.gov.bd</a></li>}
          </ul>
        </div>
      </div>
    </Page>
  );
}
