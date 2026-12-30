import type { Metadata } from "next";
import { SajaGame } from "@/components/SajaGame";
import { getPublicContent } from "@/lib/content";
import { CRIMES } from "@/lib/saja";

// পাতা একবার বানিয়ে রাখা হয়, তাই প্রতি বার ডাটাবেজ লাগে না। অনুমোদন বদলালে সাথে সাথে নতুন হয় (app/review/actions.ts)।
export const revalidate = 86400;
export const metadata: Metadata = { title: "কার সাজা বেশি?", description: "চুরি না প্রতারণা, মানহানি না জাল দলিল? আইনে কোনটার সাজা বেশি, আন্দাজ করুন।" };

export default async function SajaPage() {
  const { sections } = await getPublicContent();
  const crimes = CRIMES.flatMap((id) => {
    const s = sections.find((x) => x.id === id);
    return s?.max !== undefined && s.punishment ? [{ id, number: s.number, law: s.law, title: s.title, punishment: s.punishment, max: s.max }] : [];
  });
  return <SajaGame crimes={crimes} />;
}
