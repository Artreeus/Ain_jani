import type { Metadata } from "next";
import { LawSearch } from "@/components/LawSearch";
import { getPublicContent } from "@/lib/content";
import { slimTopics } from "@/lib/topics";

// পাতা একবার বানিয়ে রাখা হয়, তাই প্রতি বার ডাটাবেজ লাগে না। অনুমোদন বদলালে সাথে সাথে নতুন হয় (app/review/actions.ts)।
export const revalidate = 86400;
export const metadata: Metadata = { title: "কোন ধারায় পড়ে", description: "কী হয়েছে নিজের ভাষায় লিখুন, কোন ধারায় পড়ে দেখুন। শাস্তি, জামিন আর অধিকার সহজ বাংলায়।" };

export default async function LawPage() {
  const { sections, topics } = await getPublicContent();
  return (
    <LawSearch
      sections={sections.map(({ id, kind, law, number, title, meaning, punishment, max, procedure }) => ({ id, kind, law, number, title, meaning, punishment, max, procedure }))}
      topics={slimTopics(topics)}
    />
  );
}
