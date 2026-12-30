import type { Deadline } from "./types.ts";

const DAY = 86_400_000;
const parse = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
};
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

/** যেদিন থেকে গোনা শুরু সেই দিনটা বাদ যায়। মাসের শেষে না থাকা তারিখ হলে মাসের শেষ দিন। */
export function lastDay(from: string, { days, months }: Pick<Deadline, "days" | "months">): string {
  if (days) return iso(parse(from) + days * DAY);
  const start = new Date(parse(from));
  const year = start.getUTCFullYear();
  const month = start.getUTCMonth() + (months ?? 0);
  const end = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return iso(Date.UTC(year, month, Math.min(start.getUTCDate(), end)));
}

export const addDays = (from: string, days: number) => iso(parse(from) + days * DAY);

export const daysBetween = (from: string, to: string) => Math.round((parse(to) - parse(from)) / DAY);

/** ফোনের ঘড়ি যে দেশেই থাকুক, বাংলাদেশের আজকের তারিখ। */
export const todayInDhaka = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

export const bnDate = (date: string) =>
  new Date(parse(date)).toLocaleDateString("bn-BD", { dateStyle: "long", timeZone: "UTC" }).replace("য়ারী", "য়ারি");
