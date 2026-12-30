import type { Metadata } from "next";
import { PaperReader } from "@/components/PaperReader";
import { getPublicContent } from "@/lib/content";

// পাতা একবার বানিয়ে রাখা হয়, তাই প্রতি বার ডাটাবেজ লাগে না। অনুমোদন বদলালে সাথে সাথে নতুন হয় (app/review/actions.ts)।
export const revalidate = 86400;
export const metadata: Metadata = { title: "মামলার কাগজ বুঝুন", description: "এজাহার, সমন, চার্জশিট বা নোটিশের লেখা বসান। কোন ধারা, কত সাজা, জামিন হয় কিনা আর এরপর কী, সহজ বাংলায়।" };

export default async function PaperPage() {
  const { sections, papers, terms, stages } = await getPublicContent();
  return (
    <PaperReader
      sections={sections.map(({ id, kind, law, number, title, meaning, punishment, max, procedure }) => ({ id, kind, law, number, title, meaning, punishment, max, procedure }))}
      kinds={papers}
      terms={terms}
      stages={stages}
    />
  );
}
