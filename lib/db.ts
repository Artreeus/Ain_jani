import "server-only";
import postgres from "postgres";

// ডেভ মোডে ফাইল বদলালে যেন বারবার নতুন কানেকশন না খোলে।
const store = globalThis as typeof globalThis & { sql?: postgres.Sql };

export const sql = (store.sql ??= postgres(process.env.DATABASE_URL!, { max: 5 }));
