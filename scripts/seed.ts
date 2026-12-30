// টেবিল বানায়, content/*.json ডাটাবেজে তোলে, আর রিভিউয়ার অ্যাকাউন্ট তৈরি করে।
// বারবার চালানো নিরাপদ: যে লেখা বদলেছে শুধু সেটার অনুমোদন বাতিল হয়ে আবার "খসড়া" হয়।
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { hashPassword } from "../lib/password.ts";
import { loadCards, loadDrills, loadFacts, loadPapers, loadSections, loadStages, loadTerms, loadTopics } from "../lib/files.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL নেই, .env.local দেখুন");

// নিজের কম্পিউটারে ডাটাবেজটা না থাকলে বানিয়ে নেয়। Neon-এ আগে থেকেই থাকে।
const first = postgres(url, { max: 1 });
try {
  await first`select 1`;
} catch (error) {
  if ((error as { code?: string }).code !== "3D000") throw error;
  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";
  const admin = postgres(adminUrl.href, { max: 1 });
  await admin`create database ${admin(new URL(url).pathname.slice(1))}`;
  await admin.end();
} finally {
  await first.end();
}

const sql = postgres(url, { max: 1, onnotice: () => {} });
await sql.unsafe(read("db/schema.sql"));

const items = [
  ...loadSections().map((data, position) => ({ kind: "section", data, position })),
  ...loadTopics().map((data, position) => ({ kind: "topic", data, position })),
  ...loadFacts().map((data, position) => ({ kind: "fact", data, position })),
  ...loadCards().map((data, position) => ({ kind: "card", data, position })),
  ...loadPapers().map((data, position) => ({ kind: "paper", data, position })),
  ...loadTerms().map((data, position) => ({ kind: "term", data, position })),
  ...loadStages().map((data, position) => ({ kind: "stage", data, position })),
  ...loadDrills().map((data, position) => ({ kind: "drill", data, position })),
];
if (new Set(items.map((i) => i.data.id)).size !== items.length) throw new Error("দুইটা লেখার id এক হয়ে গেছে");

await sql.begin(async (tx) => {
  for (const { kind, data, position } of items) {
    const hash = createHash("sha256").update(JSON.stringify(data)).digest("hex");
    await tx`
      insert into content_items (id, kind, position, data, content_hash)
      values (${data.id}, ${kind}, ${position}, ${tx.json(data as never)}, ${hash})
      on conflict (id) do update set
        kind = excluded.kind,
        position = excluded.position,
        data = excluded.data,
        content_hash = excluded.content_hash,
        updated_at = now(),
        status = case when content_items.content_hash = excluded.content_hash then content_items.status else 'draft' end,
        reviewed_by = case when content_items.content_hash = excluded.content_hash then content_items.reviewed_by end,
        reviewed_at = case when content_items.content_hash = excluded.content_hash then content_items.reviewed_at end,
        review_note = case when content_items.content_hash = excluded.content_hash then content_items.review_note end
    `;
  }
  await tx`delete from content_items where id not in ${tx(items.map((i) => i.data.id))}`;
});
const count = (kind: string) => items.filter((i) => i.kind === kind).length;
console.log(`তোলা হয়েছে: ${count("section")}টা ধারা, ${count("topic")}টা বিষয়, ${count("fact")}টা "আইন জানো", ${count("card")}টা কার্ড`);

const { REVIEWER_EMAIL: email, REVIEWER_PASSWORD: password, REVIEWER_NAME: name } = process.env;
if (email && password) {
  const hash = await hashPassword(password);
  await sql`
    insert into reviewers (email, name, password_hash)
    values (${email.toLowerCase()}, ${name ?? email}, ${hash})
    on conflict (email) do update set name = excluded.name, password_hash = excluded.password_hash
  `;
  console.log(`রিভিউয়ার অ্যাকাউন্ট তৈরি: ${email}`);
}
await sql.end();
