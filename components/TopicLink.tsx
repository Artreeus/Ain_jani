"use client";

import Link from "next/link";
import { memory } from "@/lib/memory";

/** বিষয়ের নাম URL-এ যায় না, যাতে ব্রাউজারের ইতিহাসে না থাকে। */
export function TopicLink({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  return (
    <Link prefetch={false} href="/" className={className} onClick={() => { memory.open = { topicId: id }; }}>
      {children}
    </Link>
  );
}
