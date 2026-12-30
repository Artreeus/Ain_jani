import type { Metadata } from "next";
import Link from "next/link";
import { DeadlineRow } from "@/components/Deadlines";
import { Page } from "@/components/Page";
import { getPublicContent } from "@/lib/content";

// পাতা একবার বানিয়ে রাখা হয়, তাই প্রতি বার ডাটাবেজ লাগে না। অনুমোদন বদলালে সাথে সাথে নতুন হয় (app/review/actions.ts)।
export const revalidate = 86400;
export const metadata: Metadata = { title: "সময়সীমা", description: "অভিযোগ, নোটিশ বা মামলার শেষ দিন কবে, তারিখ দিয়ে বের করুন।" };

export default async function DeadlinePage() {
  const { sections } = await getPublicContent();
  const listed = sections.filter((s) => s.deadlines?.length);
  const laws = [...new Set(listed.map((s) => s.law))];
  return (
    <Page title="সময় কত আছে?" lead="তারিখ দিন, শেষ দিনটা দেখাবে। সময় পেরিয়ে গেলে ভালো মামলাও টেকে না। তারিখটা আপনার ফোনের বাইরে যায় না।">
      <div className="deadlines">
        {laws.map((law) => {
          const own = listed.filter((s) => s.law === law);
          return (
            <section key={law}>
              <h2>{law}</h2>
              {own.flatMap((s) => s.deadlines!.map((d) => <DeadlineRow key={s.id + d.label} deadline={d} />))}
              <p className="small">ধারা: {own.map((s, i) => <span key={s.id}>{i > 0 && ", "}<Link prefetch={false} href={`/ain/${s.id}`}>{s.number}</Link></span>)}</p>
            </section>
          );
        })}
      </div>
      {listed.length === 0 && <p>এই লেখাগুলো এখনো যাচাই শেষ হয়নি।</p>}
      <p className="note">
        হিসাবে শুরুর দিনটা ধরা হয়নি। ছুটির দিন পড়লে বা কোনো দিন নিয়ে সন্দেহ থাকলে আগেই জমা দিন, শেষ দিনের অপেক্ষা করবেন না।
        ফৌজদারি মামলার বেশির ভাগের বাঁধা সময়সীমা নেই, তবে দেরি হলে প্রমাণ দুর্বল হয়।
      </p>
    </Page>
  );
}
