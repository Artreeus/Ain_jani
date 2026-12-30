import { Guide } from "@/components/Guide";
import { getPublicContent } from "@/lib/content";

// পাতা একবার বানিয়ে রাখা হয়, তাই প্রতি বার ডাটাবেজ লাগে না। অনুমোদন বদলালে সাথে সাথে নতুন হয় (app/review/actions.ts)।
export const revalidate = 86400;

export default async function Home() {
  const { topics, sections } = await getPublicContent();
  return (
    <Guide
      topics={topics}
      sections={sections}
      aiReady={Boolean(process.env.OPENROUTER_API_KEY)}
      aiPrivate={process.env.OPENROUTER_ZDR === "true"}
    />
  );
}
