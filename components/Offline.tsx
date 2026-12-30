"use client";

import { useEffect } from "react";

/** ইন্টারনেট না থাকলেও মূল পাতাগুলো খোলে। ডেভ মোডে বন্ধ, নইলে পুরোনো কোড আটকে থাকে। */
export function Offline() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
    }
  }, []);
  return null;
}
