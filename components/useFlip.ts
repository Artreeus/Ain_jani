"use client";

import { useLayoutEffect, useRef } from "react";

/** তালিকার জিনিস জায়গা বদলালে লাফ না দিয়ে সরে যায়। data-flip দিয়ে চেনা হয়। */
export function useFlip<T extends HTMLElement>() {
  const box = useRef<T>(null);
  const before = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const now = new Map<string, number>();
    const top = box.current?.getBoundingClientRect().top ?? 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const el of box.current?.querySelectorAll<HTMLElement>("[data-flip]") ?? []) {
      const id = el.dataset.flip!;
      const y = el.getBoundingClientRect().top - top;
      const old = before.current.get(id);
      now.set(id, y);
      if (still) continue;
      if (old === undefined) el.animate([{ opacity: 0, transform: "translateX(-18px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.16,1,.3,1)" });
      else if (Math.abs(old - y) > 2) el.animate([{ transform: `translateY(${old - y}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
    }
    before.current = now;
  });
  return box;
}
