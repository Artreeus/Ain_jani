import "server-only";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { sql } from "./db";
import { createLimiter } from "./limit";
import { verifyPassword } from "./password";

// পাসওয়ার্ড আন্দাজ ঠেকাতে: একটা ইমেইলে ১৫ মিনিটে ১০ বার ভুল হলে অপেক্ষা করতে হয়।
const wrong = createLimiter(10, 15 * 60 * 1000);

// লগইন শুধু রিভিউয়ারদের জন্য। সাধারণ মানুষের কোনো অ্যাকাউন্ট লাগে না।
export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(input) {
        if (!input?.email || !input.password) return null;
        const email = input.email.trim().toLowerCase();
        if (wrong.full(email)) throw new Error("TOO_MANY");
        const [row] = await sql`select id, email, name, password_hash from reviewers where email = ${email}`;
        if (!row || !(await verifyPassword(input.password, row.password_hash))) {
          wrong.hit(email);
          return null;
        }
        wrong.clear(email);
        return { id: row.id, email: row.email, name: row.name };
      },
    }),
  ],
};

/** টোকেন থাকলেও অ্যাকাউন্টটা এখনো আছে কিনা দেখে নেয়। */
export async function currentReviewer() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  const [row] = await sql`select id, name from reviewers where email = ${session.user.email}`;
  return row ? { id: row.id as string, name: row.name as string } : null;
}
