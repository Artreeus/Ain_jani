import type { Kind } from "@/lib/content";
import type { ReviewStatus } from "@/lib/types";

export const KINDS: { id: Kind; label: string }[] = [
  { id: "section", label: "ধারা" },
  { id: "topic", label: "ঘটনা" },
  { id: "card", label: "পুলিশ কার্ড" },
  { id: "fact", label: "সত্যি না ভুল" },
  { id: "paper", label: "কাগজের ধরন" },
  { id: "term", label: "কঠিন কথা" },
  { id: "stage", label: "মামলার ধাপ" },
  { id: "drill", label: "মহড়া" },
];
export const STATUSES: { id: ReviewStatus; label: string }[] = [
  { id: "draft", label: "বাকি" },
  { id: "approved", label: "অনুমোদিত" },
  { id: "rejected", label: "বাতিল" },
];

/** বাইরে থেকে আসা মান শুধু তালিকায় থাকলেই নেওয়া হয়। */
export function readFilter(input: Record<string, unknown>) {
  return {
    kind: KINDS.find((k) => k.id === input.kind)?.id ?? "section",
    status: STATUSES.find((s) => s.id === input.status)?.id ?? "draft",
  };
}
