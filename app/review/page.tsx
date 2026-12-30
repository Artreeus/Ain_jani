import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Page } from "@/components/Page";
import { Procedure } from "@/components/Punish";
import { Stamp } from "@/components/Stamp";
import { currentReviewer } from "@/lib/auth";
import { getItems, type Kind } from "@/lib/content";
import { sql } from "@/lib/db";
import { maxText } from "@/lib/punish";
import type { Drill, Fact, PaperKind, PoliceCard, ReviewStatus, Section, Stage, Term, Topic } from "@/lib/types";
import { saveReview } from "./actions";
import { KINDS, readFilter, STATUSES } from "./filter";

export const metadata: Metadata = { title: "যাচাই", robots: { index: false } };

const bn = (n: number) => n.toLocaleString("bn-BD");
type Event = { item_id: string; status: ReviewStatus; note: string | null; created_at: Date; name: string };

export default async function ReviewPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const reviewer = await currentReviewer();
  if (!reviewer) redirect("/login");
  const params = await searchParams;
  const { kind, status } = readFilter(params);
  const [items, events] = await Promise.all([
    getItems(),
    sql<Event[]>`
      select e.item_id, e.status, e.note, e.created_at, r.name
      from review_events e join reviewers r on r.id = e.reviewer_id
      order by e.id desc
    `,
  ]);
  const shown = items.filter((i) => i.kind === kind && i.status === status);
  const count = (k: Kind, s: ReviewStatus) => items.filter((i) => i.kind === k && i.status === s).length;

  return (
    <Page
      className="review"
      title="যাচাই"
      lead={`${reviewer.name}, ${bn(items.filter((i) => i.status === "draft").length)}টা লেখা যাচাই বাকি। লেখা বদলালে অনুমোদন নিজে থেকেই বাতিল হয়ে যায়।`}
    >
      {params.changed && <p className="alarm" role="alert">লেখাটা এর মধ্যে বদলে গেছে। নতুন লেখা পড়ে আবার সিদ্ধান্ত দিন।</p>}
      <nav className="filters" aria-label="কী দেখাবে">
        <div>
          {KINDS.map((k) => (
            <Link prefetch={false} key={k.id} href={`/review?kind=${k.id}&status=${status}`} aria-current={k.id === kind ? "true" : undefined}>
              {k.label} ({bn(count(k.id, status))})
            </Link>
          ))}
        </div>
        <div>
          {STATUSES.map((s) => (
            <Link prefetch={false} key={s.id} href={`/review?kind=${kind}&status=${s.id}`} aria-current={s.id === status ? "true" : undefined}>
              {s.label} ({bn(count(kind, s.id))})
            </Link>
          ))}
        </div>
      </nav>
      {shown.length === 0 && <p>এখানে কিছু নেই।</p>}
      {shown.map((item) => {
        const history = events.filter((e) => e.item_id === item.id);
        return (
          <article key={item.id} id={item.id}>
            {item.kind === "section" && <SectionBody data={item.data as Section} />}
            {item.kind === "topic" && <TopicBody data={item.data as Topic} />}
            {item.kind === "fact" && <FactBody data={item.data as Fact} />}
            {item.kind === "card" && <CardBody data={item.data as PoliceCard} />}
            {item.kind === "paper" && <PaperBody data={item.data as PaperKind} />}
            {item.kind === "term" && <><h2>{(item.data as Term).term}</h2><p>{(item.data as Term).meaning}</p></>}
            {item.kind === "stage" && <StageBody data={item.data as Stage} />}
            {item.kind === "drill" && <DrillBody data={item.data as Drill} />}
            {item.status === "rejected"
              ? <p className="need">বাতিল করা হয়েছে, সাইটে দেখাচ্ছে না।</p>
              : <Stamp review={{ status: item.status, reviewerName: item.reviewerName, reviewedAt: item.reviewedAt }} />}
            {history.length > 0 && (
              <details>
                <summary>আগের সিদ্ধান্ত ({bn(history.length)})</summary>
                <ul>
                  {history.map((e, i) => (
                    <li key={i}>
                      {STATUSES.find((s) => s.id === e.status)?.label}, {e.name},{" "}
                      {new Date(e.created_at).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}
                      {e.note && `: ${e.note}`}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <form action={saveReview}>
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="hash" value={item.contentHash} />
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="filter" value={status} />
              <label>মন্তব্য<textarea name="note" rows={2} maxLength={1000} defaultValue={item.reviewNote ?? ""} /></label>
              <div className="actions">
                {item.status !== "approved" && <button name="status" value="approved" className="primary">অনুমোদন</button>}
                {item.status !== "rejected" && <button name="status" value="rejected" className="secondary">বাতিল</button>}
                {item.status !== "draft" && <button name="status" value="draft" className="secondary">আবার খসড়া করুন</button>}
              </div>
            </form>
          </article>
        );
      })}
    </Page>
  );
}

function SectionBody({ data }: { data: Section }) {
  return (
    <>
      <h2>{data.law}, ধারা {data.number}: {data.title}</h2>
      <p>{data.meaning}</p>
      {data.kind === "offence" && (
        <>
          <p className="punishment">{data.punishment ?? "শাস্তির অঙ্ক যাচাই বাকি।"}</p>
          <p className="small">স্কেলে দেখানো সর্বোচ্চ সাজা: {data.max === undefined ? "বসানো নেই" : maxText(data.max)}</p>
          <Procedure section={data} />
        </>
      )}
      {data.deadlines && (
        <ul>{data.deadlines.map((d) => <li key={d.label}>{d.label}: “{d.from}” থেকে {d.days ? `${bn(d.days)} দিন` : `${bn(d.months!)} মাস`}{d.waits ? " পরে" : "ের মধ্যে"}</li>)}</ul>
      )}
      <p className="small"><a href={data.sourceUrl} target="_blank" rel="noreferrer">উৎস</a>। {data.sourceNote}</p>
    </>
  );
}

function FactBody({ data }: { data: Fact }) {
  return (
    <>
      <h2>{data.claim}</h2>
      <p><strong>{data.truth ? "সত্যি" : "ভুল"}।</strong> {data.answer}</p>
      {data.section && <p className="small">ধারা: {data.section}</p>}
    </>
  );
}

function CardBody({ data }: { data: PoliceCard }) {
  return (
    <>
      <h2>কার্ড: {data.title}</h2>
      <ol>{data.lines.map((line) => <li key={line}>{line}</li>)}</ol>
      <p className="small">ধারা: {data.sections.join(", ")}</p>
    </>
  );
}

function PaperBody({ data }: { data: PaperKind }) {
  return (
    <>
      <h2>কাগজ: {data.title}</h2>
      <p>{data.what}</p>
      <ol>{data.now.map((line) => <li key={line}>{line}</li>)}</ol>
      <p className="small">যে কথায় চেনা যায়: {data.words.map((w) => w.trim()).join(", ")}</p>
    </>
  );
}

function StageBody({ data }: { data: Stage }) {
  return (
    <>
      <h2>ধাপ: {data.title}{data.time && ` (${data.time})`}</h2>
      <p>{data.what}</p>
      <h3>যার নামে মামলা</h3>
      <ul>{data.accused.map((line) => <li key={line}>{line}</li>)}</ul>
      <h3>যিনি মামলা করেছেন</h3>
      <ul>{data.victim.map((line) => <li key={line}>{line}</li>)}</ul>
      <p className="small">ধারা: {data.sections.join(", ")}</p>
    </>
  );
}

const GOOD = ["বিপদ বাড়ে", "চলে", "ভালো"];
function DrillBody({ data }: { data: Drill }) {
  return (
    <>
      <h2>মহড়া: {data.title}</h2>
      <p>{data.scene}</p>
      {data.turns.map((t) => (
        <div key={t.say}>
          <h3>{data.who}: {t.say}</h3>
          <ul>{t.options.map((o) => <li key={o.text}><strong>{o.text}</strong> ({GOOD[o.good]}) {o.why} {o.section && <span className="small">{o.section}</span>}</li>)}</ul>
        </div>
      ))}
    </>
  );
}

function TopicBody({ data }: { data: Topic }) {
  const label = (question: string, option: string) =>
    data.questions.find((q) => q.id === question)?.options.find((o) => o.id === option)?.label ?? option;
  const condition = (when?: Record<string, string[]>) =>
    when
      ? Object.entries(when).map(([q, options]) => options.map((o) => `“${label(q, o)}”`).join(" বা ")).join(", এবং ")
      : "সবসময়";
  return (
    <>
      <h2>বিষয়: {data.title}</h2>
      <h3>কখন কোন ধারা দেখায়</h3>
      <ul>{data.rules.map((r, i) => <li key={i}><strong>{r.section}</strong> ({r.level === "main" ? "মেলে" : "লাগতে পারে"}): {condition(r.when)}। <span className="small">{r.why}</span></li>)}</ul>
      <h3>সতর্কতা</h3>
      <ul>{data.notes.map((n) => <li key={n.text}>{n.text} <span className="small">({condition(n.when)})</span></li>)}</ul>
      <h3>এখন কী করবেন</h3>
      <ol>{data.steps.map((s) => <li key={s.title}><strong>{s.title}:</strong> {s.body} <span className="small">({condition(s.when)})</span></li>)}</ol>
      <h3>প্রমাণ</h3>
      <ul>{data.evidence.map((e) => <li key={e.text}>{e.text} <span className="small">({condition(e.when)})</span></li>)}</ul>
    </>
  );
}
