"use client";

import { useEffect, useRef } from "react";
import { markWords, type Part } from "@/lib/mark";

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  words: string[];
  /** কোথায় দাগ পড়বে আগে থেকে জানা থাকলে; তখন words লাগে না */
  parts?: Part[];
  maxLength?: number;
  placeholder: string;
  describedBy?: string;
  examples?: string[];
};

/** খাতার পাতার মতো লেখার ঘর। যে শব্দ থেকে কিছু ধরা গেছে সেটায় হাইলাইটার পড়ে। */
export function Khata({ id, label, value, onChange, words, parts, maxLength = 1500, placeholder, describedBy, examples }: Props) {
  const typing = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(typing.current), []);

  /** নমুনা লেখাটা চোখের সামনে লেখা হয়, যাতে বোঝা যায় লিখলে কী হয়। */
  function write(text: string) {
    clearInterval(typing.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return onChange(text);
    const letters = text.match(/\P{M}\p{M}*/gu) ?? [];
    let shown = 0;
    typing.current = setInterval(() => {
      shown += 1;
      onChange(letters.slice(0, shown).join(""));
      if (shown >= letters.length) clearInterval(typing.current);
    }, 32);
  }

  return (
    <>
      <label htmlFor={id} className="sr">{label}</label>
      <div className="khata">
        <div className="khata-marks" aria-hidden="true">
          {parts?.length || words.length
            ? (parts ?? markWords(value, words)).map((p, i) => (p.hit ? <mark key={`${p.text}-${i}`}>{p.text}</mark> : <span key={i}>{p.text}</span>))
            : value}
          {"\u200b"}
        </div>
        <textarea
          id={id}
          maxLength={maxLength}
          value={value}
          onChange={(e) => {
            clearInterval(typing.current);
            onChange(e.target.value);
          }}
          placeholder={placeholder}
          aria-describedby={describedBy}
        />
      </div>
      {examples && !value && (
        <div className="samples">
          <span>একটা চেপে দেখুন, কী হয়:</span>
          {examples.map((e) => <button key={e} type="button" onClick={() => write(e)}>{e}</button>)}
        </div>
      )}
    </>
  );
}
