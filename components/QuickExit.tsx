"use client";

import { clearMemory, WIPE } from "@/lib/memory";

export function QuickExit() {
  function leave() {
    clearMemory();
    window.dispatchEvent(new Event(WIPE));
    // replace, যাতে "পেছনে" চাপলে এই পাতা আর না আসে।
    window.location.replace("https://www.google.com/");
  }
  return <button type="button" className="exit" onClick={leave}>দ্রুত বের হন</button>;
}
