export type NumberGroup = { join: "" | "," | "ও" | "থেকে"; digits: string; rest: string };

/** "৪৬ক থেকে ৪৬ঙ" → দুইটা নম্বর আর মাঝের কথা। "৩ ও ৪" এক মাপে লিখলে "৩৩৪" পড়া যায়, তাই ভাগ করা লাগে। */
export function splitNumber(value: string): NumberGroup[] {
  const parts = value.split(/\s*(,)\s*|\s+(ও|থেকে)\s+/).filter((p) => p !== undefined);
  const groups: NumberGroup[] = [];
  let join: NumberGroup["join"] = "";
  for (const part of parts) {
    if (part === "," || part === "ও" || part === "থেকে") {
      join = part;
      continue;
    }
    const digits = part.match(/^[০-৯]*/)![0];
    groups.push({ join, digits, rest: part.slice(digits.length) });
    join = "";
  }
  return groups;
}

// "ও", "থেকে", "ক" বড় নম্বরে বেশি ছোট, তালিকায় কম ছোট (globals.css-এর .join আর .part), তাই চওড়াও আলাদা।
const BIG = { "": 0, ",": 0.26, ও: 0.5, থেকে: 0.92, letter: 0.33, bracket: 0.17 };
const SMALL = { "": 0, ",": 0.4, ও: 1, থেকে: 1.85, letter: 0.5, bracket: 0.26 };

/** লেখাটা কত চওড়া হবে, হরফের মাপের কত গুণ। এটা দিয়ে নম্বর সবসময় ঘরের মাপে বসে। */
export function numberWidth(value: string, big = false) {
  const wide = big ? BIG : SMALL;
  return splitNumber(value).reduce(
    (sum, g) => sum + wide[g.join] + g.digits.length * 0.56 + [...g.rest].reduce((n, c) => n + (/[()]/.test(c) ? wide.bracket : wide.letter), 0), 0.04);
}

const value = (digits: string) => Number([...digits].map((d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).join(""));

/** "৯৬ থেকে ১০৬"-এর ভেতরে ১০০-ও পড়ে। */
export function coversNumber(number: string, asked: string): boolean {
  const groups = splitNumber(number);
  return groups.some((g, i) => g.digits === asked || (g.join === "থেকে" && value(groups[i - 1]!.digits) <= value(asked) && value(asked) <= value(g.digits)));
}
