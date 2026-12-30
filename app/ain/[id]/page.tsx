import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeadlineRow } from "@/components/Deadlines";
import { Dhara } from "@/components/Dhara";
import { Page } from "@/components/Page";
import { Procedure, Ruler } from "@/components/Punish";
import { ShareCard } from "@/components/ShareCard";
import { Speak } from "@/components/Speak";
import { Stamp } from "@/components/Stamp";
import { TopicLink } from "@/components/TopicLink";
import { getPublicContent } from "@/lib/content";

// ধারার পাতা প্রথম বার কেউ খুললে বানানো হয়, তারপর রাখা থাকে।
export const revalidate = 86400;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ id: string }> };

async function load(params: Props["params"]) {
  const { id } = await params;
  const { sections, topics } = await getPublicContent();
  const section = sections.find((s) => s.id === id);
  if (!section) notFound();
  const near = sections.filter((s) => s.law === section.law);
  const at = near.indexOf(section);
  return { section, before: near[at - 1], after: near[at + 1], topics: topics.filter((t) => t.rules.some((r) => r.section === id)) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await load(params);
  return { title: `${section.law}, ধারা ${section.number}`, description: section.title };
}

export default async function SectionPage({ params }: Props) {
  const { section, before, after, topics } = await load(params);
  return (
    <Page
      className="section-page"
      title={<><span className="sr">ধারা {section.number}: </span>{section.title}</>}
      lead={<><Link prefetch={false} href="/ain">আইনের তালিকা</Link> / {section.law}</>}
      aside={<div className="big-number" aria-hidden="true"><Dhara value={section.number} /></div>}
    >
      <div className="section-main">
        <p className="meaning">{section.meaning}</p>
        {section.kind === "offence" && (
          <section>
            <h2>শাস্তি</h2>
            {section.max !== undefined && <Ruler max={section.max} />}
            <p className="punishment">{section.punishment ?? "শাস্তির অঙ্ক যাচাই বাকি।"}</p>
            <Procedure section={section} />
          </section>
        )}
        {section.deadlines && (
          <section>
            <h2>সময় কত আছে</h2>
            {section.deadlines.map((d) => <DeadlineRow key={d.label} deadline={d} />)}
          </section>
        )}
        <div className="tools">
          <Speak text={[`ধারা ${section.number}`, section.title, section.meaning, section.punishment && `শাস্তি: ${section.punishment}`].filter(Boolean).join("। ")} />
          <ShareCard number={section.number} title={section.title} line={section.punishment ?? section.meaning} law={section.law} max={section.max} path={`/ain/${section.id}`} />
        </div>
        <div className="source">
          <Stamp review={section.review} />
          <p className="small"><a href={section.sourceUrl} target="_blank" rel="noreferrer">উৎস</a>। {section.sourceNote}</p>
        </div>
      </div>
      {topics.length > 0 && (
        <section>
          <h2>কোন ঘটনায় লাগতে পারে</h2>
          <ul className="topics cols">
            {topics.map((t) => (
              <li key={t.id} className={`tone-${t.door}`}><TopicLink id={t.id}><strong>{t.title}</strong><span>{t.short}</span></TopicLink></li>
            ))}
          </ul>
        </section>
      )}
      <nav className="turn" aria-label="পাশের ধারা">
        {before ? <Link prefetch={false} href={`/ain/${before.id}`}>← <b>{before.number}</b> {before.title}</Link> : <span />}
        {after && <Link prefetch={false} href={`/ain/${after.id}`}><b>{after.number}</b> {after.title} →</Link>}
      </nav>
    </Page>
  );
}
