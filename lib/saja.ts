import { place } from "./punish.ts";
import type { Max } from "./types.ts";

export type Crime = { id: string; number: string; law: string; title: string; punishment: string; max: Max };

/**
 * "কার সাজা বেশি" খেলার অপরাধ। রোজকার জীবনের, আর সাজা শুনলে অবাক লাগে এমন।
 * যৌন অপরাধ, শিশু আর খুন ইচ্ছা করেই নেই: ভুক্তভোগীর কষ্ট নিয়ে খেলা না।
 */
export const CRIMES = [
  "pc-379", "pc-420", "pc-341", "pc-467", "pc-352", "pc-411", "pc-489B", "pc-447", "pc-211", "pc-323", "pc-494", "pc-161", "pc-500",
  "pc-170", "pc-186", "pc-193", "pc-325", "pc-342", "pc-380", "pc-392", "pc-395", "pc-406", "pc-448", "pc-504", "pc-436", "pc-385",
  "dowry-3", "con-41", "con-46", "con-51", "con-53", "oe-31", "par-5", "mflo-6", "csa-18", "csa-22", "ni-138", "rta-66", "rta-80",
  "rta-85", "tel-70", "gam-1", "land-5", "land-7", "ani-6", "spa-25B",
];

/** শুরুটা সবার জন্য এক, পরেরগুলো এলোমেলো। সমান সাজার দুইটা পাশাপাশি আসে না। */
export function nextCrime(all: Crime[], now: Crime, used: Set<string>, random = Math.random): Crime | undefined {
  const fits = all.filter((c) => !used.has(c.id) && c.id !== now.id && place(c.max) !== place(now.max));
  return fits[Math.floor(random() * fits.length)];
}
export const isMore = (a: Crime, b: Crime) => place(a.max) > place(b.max);
