"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { LawCard, Reviewed, Stage } from "@/lib/types";
import { Speak } from "./Speak";
import { allDraft, Stamp } from "./Stamp";

const bn = (n: number) => n.toLocaleString("bn-BD");

/** ফৌজদারি মামলা শুরু থেকে শেষ। at = হাতের কাগজটা কোন ধাপের। */
export function CasePath({ stages, sections, at }: { stages: Reviewed<Stage>[]; sections: LawCard[]; at?: string }) {
  const [open, setOpen] = useState(at ?? stages[0]?.id);
  const [role, setRole] = useState<"accused" | "victim">("accused");
  const line = useRef<HTMLDivElement>(null);
  useEffect(() => { if (at) setOpen(at); }, [at]);

  const index = Math.max(0, stages.findIndex((s) => s.id === open));
  useEffect(() => {
    // শুধু রেখাটা সরে, পুরো পাতা না।
    const box = line.current;
    const stop = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (box && stop) box.scrollTo({ left: stop.offsetLeft - box.clientWidth / 2 + stop.offsetWidth / 2, behavior: "smooth" });
  }, [index]);

  const stage = stages[index];
  if (!stage) return null;
  const laws = stage.sections.flatMap((id) => sections.find((s) => s.id === id) ?? []);

  return (
    <section className="case-path" id="poth">
      <h2>মামলা এখন কোথায়, এরপর কী</h2>
      <div className="chips" role="group" aria-label="আপনি কে">
        <button type="button" aria-pressed={role === "accused"} onClick={() => setRole("accused")}>আমার নামে মামলা</button>
        <button type="button" aria-pressed={role === "victim"} onClick={() => setRole("victim")}>আমি মামলা করেছি</button>
      </div>
      <div className="line" ref={line} role="group" aria-label="মামলার ধাপ" style={{ "--done": index / (stages.length - 1), "--count": stages.length } as React.CSSProperties}>
        {stages.map((s, i) => (
          <button key={s.id} type="button" className={i <= index ? "stop past" : "stop"} aria-pressed={i === index} onClick={() => setOpen(s.id)}>
            <i aria-hidden="true">{bn(i + 1)}</i>
            <span>{s.title}</span>
            {s.time && <small>{s.time}</small>}
            {s.id === at && <mark>আপনার কাগজ</mark>}
          </button>
        ))}
      </div>
      <div className="stage" key={stage.id + role} aria-live="polite">
        <h3>{stage.title}{stage.time && <span>{stage.time}</span>}</h3>
        <p>{stage.what}</p>
        <ul className="plain">{stage[role].map((l) => <li key={l}>{l}</li>)}</ul>
        {laws.length > 0 && <p className="small">আইন: {laws.map((s, i) => <span key={s.id}>{i > 0 && ", "}<Link prefetch={false} href={`/ain/${s.id}`}>{s.number}</Link></span>)}</p>}
        <div className="actions">
          <button type="button" className="secondary" disabled={index === 0} onClick={() => setOpen(stages[index - 1]!.id)}>আগের ধাপ</button>
          <button type="button" className="primary" disabled={index === stages.length - 1} onClick={() => setOpen(stages[index + 1]!.id)}>পরের ধাপ</button>
          <Speak text={[stage.title, stage.what, ...stage[role]].join("। ")} />
        </div>
      </div>
      <p className="small">এটা সাধারণ ফৌজদারি মামলার পথ। সব মামলায় সব ধাপ আসে না, বিশেষ আইনের মামলায় আদালত আর সময় আলাদা হতে পারে।</p>
      {allDraft(stages) && <Stamp review={stage.review} />}
    </section>
  );
}
