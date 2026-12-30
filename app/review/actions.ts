"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentReviewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { readFilter } from "./filter";

export async function saveReview(form: FormData) {
  const reviewer = await currentReviewer();
  if (!reviewer) redirect("/login");

  const id = String(form.get("id") ?? "");
  const hash = String(form.get("hash") ?? "");
  const status = String(form.get("status") ?? "");
  const note = String(form.get("note") ?? "").trim().slice(0, 1000) || null;
  if (!["approved", "rejected", "draft"].includes(status)) throw new Error("অচেনা অবস্থা");

  const saved = await sql.begin(async (tx) => {
    // hash মেলানো হয়, যাতে পাতা খোলার পর লেখা বদলে গেলে না-পড়া লেখা অনুমোদন না হয়ে যায়।
    const rows = await tx`
      update content_items
      set status = ${status}, reviewed_by = ${reviewer.id}, reviewed_at = now(), review_note = ${note}
      where id = ${id} and content_hash = ${hash}
      returning id
    `;
    if (rows.length === 0) return false;
    await tx`
      insert into review_events (item_id, content_hash, reviewer_id, status, note)
      values (${id}, ${hash}, ${reviewer.id}, ${status}, ${note})
    `;
    return true;
  });
  revalidatePath("/", "layout");
  const back = readFilter({ kind: form.get("kind"), status: form.get("filter") });
  redirect(`/review?kind=${back.kind}&status=${back.status}${saved ? "" : "&changed=1"}`);
}
