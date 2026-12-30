"use client";

import { useEffect, useRef, useState } from "react";
import { drawCard } from "@/lib/shareCard";
import type { Max } from "@/lib/types";

type Props = { number: string; title: string; line: string; law: string; path: string; max?: Max; label?: string };

/** আগে ছবিটা দেখায়, তারপর শেয়ার বা নামানো। */
export function ShareCard({ number, title, line, law, path, max, label = "ছবি বানিয়ে শেয়ার করুন" }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [card, setCard] = useState<{ file: File; url: string } | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => () => { if (card) URL.revokeObjectURL(card.url); }, [card]);

  async function make() {
    setStatus("");
    try {
      const blob = await drawCard({ number, title, line, law, max, site: window.location.host });
      const file = new File([blob], "ain-jani.png", { type: "image/png" });
      setCard({ file, url: URL.createObjectURL(blob) });
      dialog.current?.showModal();
    } catch {
      setStatus("ছবিটা বানানো যায়নি।");
    }
  }
  async function share() {
    if (!card) return;
    const url = window.location.origin + path;
    try {
      if (navigator.canShare?.({ files: [card.file] })) await navigator.share({ files: [card.file], text: `${number} ${title}\n${url}` });
      else {
        await navigator.clipboard.writeText(url);
        setStatus("এই ফোনে সরাসরি শেয়ার হয় না। লিংক কপি হয়েছে, ছবিটা নামিয়ে নিন।");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setStatus("শেয়ার করা যায়নি, ছবিটা নামিয়ে নিন।");
    }
  }

  return (
    <>
      <button type="button" className="secondary" onClick={make}>{label}</button>
      <dialog ref={dialog} className="paper share-card" aria-label="শেয়ার করার ছবি" onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }}>
        {card && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={card.url} width={1080} height={1350} alt={`${number}, ${title}। ${line}`} />
            <div className="actions">
              <button type="button" className="primary" onClick={share}>শেয়ার করুন</button>
              <a className="secondary" href={card.url} download="ain-jani.png">নামিয়ে নিন</a>
              <button type="button" className="secondary" onClick={() => dialog.current?.close()}>বন্ধ</button>
            </div>
          </>
        )}
        <p className="message" role="status">{status}</p>
      </dialog>
    </>
  );
}
