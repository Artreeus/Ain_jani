"use client";

import { useEffect, useId, useState } from "react";
import { bnDate, daysBetween, lastDay, todayInDhaka } from "@/lib/deadline";
import type { Deadline } from "@/lib/types";

const bn = (n: number) => n.toLocaleString("bn-BD");
const span = (d: Deadline) => (d.days ? `${bn(d.days)} দিন` : `${bn(d.months!)} মাস`);

/** তারিখ দিলে শেষ দিন বের করে। তারিখটা ফোনের বাইরে যায় না। */
export function DeadlineRow({ deadline }: { deadline: Deadline }) {
  const id = useId();
  const [from, setFrom] = useState("");
  const [today, setToday] = useState("");
  useEffect(() => setToday(todayInDhaka()), []);

  const last = from && lastDay(from, deadline);
  const left = last && today ? daysBetween(today, last) : 0;
  const total = last ? daysBetween(from, last) : 1;
  const used = Math.min(1, Math.max(0, (total - left) / total));
  const state = !last ? "" : deadline.waits ? (left > 0 ? "ok" : "over") : left < 0 ? "late" : left <= 7 ? "soon" : "ok";

  return (
    <div className={`deadline ${state}`}>
      <h3>{deadline.label} <span>{span(deadline)}{deadline.waits ? " পরে" : "ের মধ্যে"}</span></h3>
      <label htmlFor={id}>{deadline.from}</label>
      <input id={id} type="date" value={from} max={deadline.waits ? undefined : today || undefined} onChange={(e) => setFrom(e.target.value)} />
      {last && today && (
        <div role="status" className="deadline-out">
          <div className="days"><span style={{ transform: `scaleX(${used})` }} /></div>
          <p>
            {deadline.waits
              ? left > 0 ? <><strong>{bnDate(last)}</strong> থেকে কার্যকর, আর {bn(left)} দিন।</> : <><strong>{bnDate(last)}</strong> তারিখে সময় পূর্ণ হয়েছে।</>
              : left < 0 ? <>শেষ দিন ছিল <strong>{bnDate(last)}</strong>। দেরির যুক্তিসংগত কারণ থাকলে উকিলকে জিজ্ঞেস করুন।</>
                : left === 0 ? <><strong>আজই শেষ দিন।</strong></>
                  : <>শেষ দিন <strong>{bnDate(last)}</strong>, আর {bn(left)} দিন।</>}
          </p>
        </div>
      )}
    </div>
  );
}
