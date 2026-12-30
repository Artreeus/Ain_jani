import "server-only";
import { cache } from "react";
import { sql } from "./db";
import type { Drill, Fact, PaperKind, PoliceCard, Reviewed, ReviewStatus, Section, Stage, Term, Topic } from "./types";

export type Kind = "section" | "topic" | "fact" | "card" | "paper" | "term" | "stage" | "drill";

export type Item = {
  id: string;
  kind: Kind;
  data: Section | Topic | Fact | PoliceCard | PaperKind | Term | Stage | Drill;
  contentHash: string;
  status: ReviewStatus;
  reviewerName: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
};

export async function getItems(): Promise<Item[]> {
  const rows = await sql`
    select c.id, c.kind, c.data, c.content_hash, c.status, c.review_note, c.reviewed_at, r.name as reviewer_name
    from content_items c left join reviewers r on r.id = c.reviewed_by
    order by c.kind, c.position
  `;
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    data: row.data,
    contentHash: row.content_hash,
    status: row.status,
    reviewerName: row.reviewer_name,
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
    reviewNote: row.review_note,
  }));
}

/** সাধারণ মানুষ যা দেখবে। SHOW_DRAFTS=true না থাকলে শুধু অনুমোদিত লেখা; বাতিল লেখা কখনোই না। */
export const getPublicContent = cache(async () => {
  const drafts = process.env.SHOW_DRAFTS === "true";
  const visible = (await getItems()).filter(
    (item) => item.status === "approved" || (drafts && item.status === "draft"),
  );
  const pick = <T,>(kind: Kind) =>
    visible
      .filter((item) => item.kind === kind)
      .map((item) => ({
        ...(item.data as T),
        review: { status: item.status, reviewerName: item.reviewerName, reviewedAt: item.reviewedAt },
      })) as Reviewed<T>[];
  return {
    sections: pick<Section>("section"),
    topics: pick<Topic>("topic"),
    facts: pick<Fact>("fact"),
    cards: pick<PoliceCard>("card"),
    papers: pick<PaperKind>("paper"),
    terms: pick<Term>("term"),
    stages: pick<Stage>("stage"),
    drills: pick<Drill>("drill"),
  };
});
