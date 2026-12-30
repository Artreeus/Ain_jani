// প্রজেক্টের নিজের Postgres চালু/বন্ধ করে (.pgdata, পোর্ট 5433)।
// কম্পিউটারে আগে থেকে থাকা 5432-এর Postgres-এ হাত দেয় না।
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const bin = process.env.PGBIN ?? "C:/Program Files/PostgreSQL/17/bin";
const pgctl = path.join(bin, process.platform === "win32" ? "pg_ctl.exe" : "pg_ctl");
const action = process.argv[2];

if (!existsSync(pgctl)) {
  console.error(`pg_ctl পাওয়া যায়নি: ${pgctl}. PGBIN দিয়ে ঠিক ফোল্ডার বলে দিন।`);
  process.exit(1);
}

// -D আপেক্ষিক রাখা হয়েছে, কারণ ফোল্ডারের নামে "&" আছে।
const run = (...args) =>
  spawnSync(pgctl, [...args, "-D", ".pgdata"], { cwd: root, stdio: "ignore" }).status;

if (action === "start") {
  if (run("status") === 0) {
    console.log("ডাটাবেজ আগে থেকেই চালু (পোর্ট 5433)");
  } else {
    const code = run("start", "-w", "-t", "30", "-l", ".pgdata/server.log", "-o", "-p 5433 -c listen_addresses=127.0.0.1");
    console.log(code === 0 ? "ডাটাবেজ চালু হয়েছে (পোর্ট 5433)" : "চালু হয়নি, .pgdata/server.log দেখুন");
    process.exit(code ?? 1);
  }
} else if (action === "stop") {
  const code = run("stop", "-w", "-m", "fast");
  console.log(code === 0 ? "ডাটাবেজ বন্ধ হয়েছে" : "ডাটাবেজ চালু ছিল না");
} else {
  console.error("ব্যবহার: node scripts/db.mjs start|stop");
  process.exit(1);
}
