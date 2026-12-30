import type { Metadata } from "next";
import { DrillRoom } from "@/components/DrillRoom";
import { getPublicContent } from "@/lib/content";

// পাতা একবার বানিয়ে রাখা হয়, তাই প্রতি বার ডাটাবেজ লাগে না। অনুমোদন বদলালে সাথে সাথে নতুন হয় (app/review/actions.ts)।
export const revalidate = 86400;
export const metadata: Metadata = { title: "পুলিশের সামনে মহড়া", description: "সার্জেন্ট থামালে, বাসায় ধরতে এলে বা থানা মামলা না নিলে কী বলবেন, আগে থেকে মহড়া দিন।" };

export default async function DrillPage() {
  const { drills, sections, topics } = await getPublicContent();
  const used = new Set(drills.flatMap((d) => d.turns.flatMap((t) => t.options.map((o) => o.section))));
  return (
    <DrillRoom
      drills={drills.map((d) => ({ ...d, hasTopic: topics.some((t) => t.id === d.topic) }))}
      laws={sections.filter((s) => used.has(s.id)).map(({ id, number, title }) => ({ id, number, title }))}
    />
  );
}
