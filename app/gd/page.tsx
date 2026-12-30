import type { Metadata } from "next";
import { GdDraft } from "@/components/GdDraft";
import { getPublicContent } from "@/lib/content";
import { slimTopics } from "@/lib/topics";

// পাতা একবার বানিয়ে রাখা হয়, তাই প্রতি বার ডাটাবেজ লাগে না। অনুমোদন বদলালে সাথে সাথে নতুন হয় (app/review/actions.ts)।
export const revalidate = 86400;
export const metadata: Metadata = { title: "জিডি আর চিঠি", description: "কী হয়েছে লিখুন, কোন চিঠি লাগবে দেখুন। জিডি, মামলার অভিযোগ, পাওনা টাকা, বেতন, ভাড়া, ঘুষ বা লিগ্যাল এইডের আবেদন নিজে লিখুন।" };

export default async function GdPage() {
  const { topics } = await getPublicContent();
  return <GdDraft topics={slimTopics(topics)} />;
}
