import type { Metadata } from "next";
import Link from "next/link";
import { FactDeck } from "@/components/FactDeck";
import { Page } from "@/components/Page";
import { getPublicContent } from "@/lib/content";

// পাতা একবার বানিয়ে রাখা হয়, তাই প্রতি বার ডাটাবেজ লাগে না। অনুমোদন বদলালে সাথে সাথে নতুন হয় (app/review/actions.ts)।
export const revalidate = 86400;
export const metadata: Metadata = { title: "সত্যি না ভুল", description: "প্রচলিত কথাগুলো সত্যি না ভুল, নিজে যাচাই করুন।" };

export default async function FactsPage() {
  const { facts, sections } = await getPublicContent();
  // যে ধারা এখনো দেখানো হচ্ছে না সেটার লিংকও না।
  const shown = facts.map((f) => (sections.some((s) => s.id === f.section) ? f : { ...f, section: undefined }));
  return (
    <Page title="সত্যি না ভুল?" lead="আইন নিয়ে মানুষ যা বলে তার অনেকটাই ঠিক না। আপনি কয়টা জানেন?"
      aside={<Link prefetch={false} href="/jano/saja" className="practice"><b>কার সাজা বেশি?</b><span>দুইটা অপরাধ, একটা আন্দাজ</span></Link>}>
      {facts.length > 0 ? <FactDeck facts={shown} /> : <p>এই লেখাগুলো এখনো যাচাই শেষ হয়নি।</p>}
    </Page>
  );
}
