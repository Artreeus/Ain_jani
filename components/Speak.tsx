"use client";

import { useEffect, useState } from "react";

/** ফোনে বসানো বাংলা কণ্ঠ। যে কণ্ঠ লেখাটা ইন্টারনেটে পাঠিয়ে পড়ে সেটা নেওয়া হয় না, কে কী পড়ছে তা যেন বাইরে না যায়। */
function useVoice() {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const find = () => {
      const own = window.speechSynthesis.getVoices().filter((v) => /^bn\b/i.test(v.lang.replace("_", "-")) && v.localService);
      setVoice(own.find((v) => /BD/i.test(v.lang)) ?? own[0] ?? null);
    };
    find();
    window.speechSynthesis.addEventListener("voiceschanged", find);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", find);
  }, []);
  return voice;
}

/** যাঁরা পড়তে পারেন না বা কষ্ট হয় তাঁদের জন্য। ফোনে বাংলা কণ্ঠ না থাকলে বোতামটাই আসে না। */
export function Speak({ text, label = "পড়ে শোনান" }: { text: string; label?: string }) {
  const voice = useVoice();
  const [on, setOn] = useState(false);
  // লেখা বদলালে বা পাতা ছাড়লে আগের পড়া থামে।
  useEffect(() => {
    setOn(false);
    return () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, [text]);
  if (!voice) return null;

  function toggle() {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (on) return setOn(false);
    // লম্বা লেখা একবারে দিলে কিছু ফোনে মাঝপথে থেমে যায়, তাই বাক্য ধরে।
    const lines = text.split(/(?<=[।?!])\s*/).filter((l) => /[\p{L}\p{N}]/u.test(l));
    lines.forEach((line, i) => {
      const say = new SpeechSynthesisUtterance(line);
      say.voice = voice;
      say.lang = voice!.lang;
      say.rate = 0.92;
      if (i === lines.length - 1) say.onend = () => setOn(false);
      say.onerror = () => setOn(false);
      synth.speak(say);
    });
    setOn(true);
  }
  return <button type="button" className={on ? "speak on" : "speak"} aria-pressed={on} onClick={toggle}><i aria-hidden="true"><b /><b /><b /></i>{on ? "থামান" : label}</button>;
}
