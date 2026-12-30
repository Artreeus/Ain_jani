import { aiConfigFromEnv, understandStory } from "@/lib/ai";
import { getPublicContent } from "@/lib/content";
import { createLimiter } from "@/lib/limit";
import { guessTopic } from "@/lib/story";

const MIN = 10;
const MAX = 1500;

// একজন যেন সবার দিনের ফ্রি কোটা শেষ না করে।
const limiter = createLimiter(10, 10 * 60 * 1000);

const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { story?: unknown } | null;
  const story = typeof body?.story === "string" ? body.story.trim() : "";
  if (story.length < MIN || story.length > MAX) {
    return reply({ error: "ঘটনাটা ১০ থেকে ১,৫০০ অক্ষরের মধ্যে লিখুন।" }, 400);
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limiter.full(ip)) {
    return reply({ error: "অল্প সময়ে অনেকবার চেষ্টা হয়েছে। নিচ থেকে নিজে বিষয় বেছে নিন।" }, 429);
  }

  limiter.hit(ip);

  const { topics } = await getPublicContent();
  const config = aiConfigFromEnv();
  if (config) {
    try {
      return reply({ ...(await understandStory(story, topics, config)), source: "ai" });
    } catch (error) {
      // লেখাটা লগে যায় না, শুধু এররের ধরন।
      console.error("understand failed:", error instanceof Error ? error.name + " " + error.message.slice(0, 40) : "unknown");
    }
  }
  return reply({ topic: guessTopic(story, topics), answers: {}, danger: false, source: "keywords" });
}
