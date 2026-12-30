import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";
import { PoliceDeck } from "@/components/PoliceDeck";
import { getPublicContent } from "@/lib/content";

// পাতা একবার বানিয়ে রাখা হয়, তাই প্রতি বার ডাটাবেজ লাগে না। অনুমোদন বদলালে সাথে সাথে নতুন হয় (app/review/actions.ts)।
export const revalidate = 86400;
export const metadata: Metadata = { title: "পুলিশ সামনে", description: "রাস্তায় থামালে, গ্রেপ্তার করলে, তল্লাশি করলে বা থানায় ডাকলে কী করবেন।" };

const PHONES = [
  { href: "tel:16699", number: "১৬৬৯৯", what: "সরকারি লিগ্যাল এইড, বিনা খরচে উকিলের পরামর্শ" },
  { href: "tel:999", number: "৯৯৯", what: "বিপদে পুলিশ, অ্যাম্বুলেন্স, ফায়ার সার্ভিস" },
  { href: "tel:109", number: "১০৯", what: "নারী ও শিশু নির্যাতন, ২৪ ঘণ্টা" },
  { href: "tel:1098", number: "১০৯৮", what: "শিশু সহায়তা, ২৪ ঘণ্টা" },
  { href: "tel:106", number: "১০৬", what: "দুদক, কেউ ঘুষ চাইলে" },
  { href: "tel:16121", number: "১৬১২১", what: "ভোক্তা অধিকার, পণ্যে বা সেবায় ঠকলে" },
  { href: "tel:16135", number: "১৬১৩৫", what: "প্রবাসবন্ধু, বিদেশে কাজ নিয়ে সমস্যা" },
  { href: "tel:01320002001", number: "০১৩২০-০০২০০১", what: "নারীদের সাইবার সহায়তা, পুলিশ" },
  { href: "tel:09612119911", number: "০৯৬১২-১১৯৯১১", what: "কান পেতে রই, মন ভালো না থাকলে, বিকাল ৩টা থেকে রাত ৩টা" },
];

export default async function PolicePage() {
  const { cards, topics, sections, drills } = await getPublicContent();
  const shown = cards.map((c) => ({
    ...c,
    hasTopic: topics.some((t) => t.id === c.topic),
    laws: c.sections.flatMap((id) => sections.find((s) => s.id === id) ?? []).map(({ id, law, number }) => ({ id, law, number })),
  }));
  return (
    <Page tone="police" title="পুলিশ সামনে?" lead="শান্ত থাকুন। এখন কী হচ্ছে সেটা বেছে নিন।"
      aside={drills.length > 0 && <Link prefetch={false} href="/police/mohora" className="practice"><b>এখনো কিছু হয়নি?</b><span>কী বলবেন, আগে মহড়া দিয়ে রাখুন</span></Link>}>
      <div className="beside">
      {shown.length > 0 ? <PoliceDeck cards={shown} /> : <p>এই লেখাগুলো এখনো যাচাই শেষ হয়নি। জরুরি হলে লিগ্যাল এইড হেল্পলাইন ১৬৬৯৯।</p>}
      <section className="phone-list">
        <h2>যাদের ফোন করবেন</h2>
        <ul className="phones">
          {PHONES.map((p) => <li key={p.href}><a href={p.href}><b>{p.number}</b><span>{p.what}</span></a></li>)}
        </ul>
        <p className="small">একবার খুলে রাখলে এই পাতা ইন্টারনেট ছাড়াও খোলে।</p>
      </section>
      </div>
    </Page>
  );
}
