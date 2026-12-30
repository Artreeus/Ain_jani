import assert from "node:assert/strict";
import { test } from "node:test";
import { aiConfigFromEnv, buildFormPrompt, buildTopicPrompt, parseAnswers, parseTopic, understandStory } from "../lib/ai.ts";
import { loadTopics } from "../lib/files.ts";

const topics = loadTopics();

/** একটার বেশি লেখা দিলে প্রতিটা অনুরোধে পরেরটা যায়। */
function fakeFetch(content: string | string[], status = 200) {
  const sent: any[] = [];
  const replies = [content].flat();
  const fetcher = (async (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    const text = replies[Math.min(sent.length, replies.length) - 1];
    return new Response(JSON.stringify({ choices: [{ message: { content: text } }] }), { status });
  }) as typeof fetch;
  return { sent, fetcher };
}

test("মডেলের বানানো বিষয়, ধারা বা অপশন ফেলে দেয়", () => {
  const assault = topics.find((t) => t.id === "physical-assault")!;
  const reply = '```json\n{"topic":"physical-assault","danger":"yes"}\n```';
  assert.deepEqual(parseTopic(reply, topics), { topic: assault, danger: false });
  assert.deepEqual(parseTopic('{"topic":"land"}', topics), { topic: null, danger: false });
  assert.deepEqual(parseAnswers('{"answers":{"injury":["minor"],"weapon":["laser"],"section":["302"]}}', assault), { injury: ["minor"] });
});

test("দুই ধাপে জিজ্ঞেস করে: আগে বিষয়, পরে শুধু সেই বিষয়ের প্রশ্ন", async () => {
  const config = { apiKey: "k", models: ["m"], zdr: false };
  const ok = fakeFetch(['{"topic":"traffic","danger":true}', '{"answers":{"reason":["signal"]}}']);
  assert.deepEqual(await understandStory("গল্প", topics, config, ok.fetcher), { topic: "traffic", answers: { reason: ["signal"] }, danger: true });
  assert.equal(ok.sent.length, 2);
  assert.ok(ok.sent[1].messages[0].content.includes("সিগন্যাল"));
  assert.ok(!ok.sent[1].messages[0].content.includes("কতটা জখম"));

  const half = fakeFetch(['{"topic":"traffic"}', "দুঃখিত"]);
  assert.deepEqual(await understandStory("গল্প", topics, config, half.fetcher), { topic: "traffic", answers: {}, danger: false });
});

test("ভাঙা উত্তরের এররে উত্তরের লেখা থাকে না", () => {
  for (const text of ["", "দুঃখিত", "{গোপন কথা}"]) {
    assert.throws(() => parseTopic(text, topics), (e: Error) => !e.message.includes("গোপন"));
  }
});

test("ZDR চালু থাকলে অনুরোধে সেটা যায়, বন্ধ থাকলে যায় না", async () => {
  const on = fakeFetch('{"topic":null}');
  await understandStory("গল্প", topics, { apiKey: "k", models: ["m"], zdr: true }, on.fetcher);
  assert.deepEqual(on.sent[0].provider, { zdr: true, data_collection: "deny" });
  assert.equal(on.sent[0].messages[1].content, "গল্প");

  const off = fakeFetch('{"topic":null}');
  await understandStory("গল্প", topics, { apiKey: "k", models: ["a:free", "b:free"], zdr: false }, off.fetcher);
  assert.equal(off.sent[0].provider, undefined);
  assert.deepEqual(off.sent[0].models, ["a:free", "b:free"]);
});

test("OpenRouter ব্যস্ত থাকলে এরর দেয়, যাতে API বিকল্প পথে যায়", async () => {
  const busy = fakeFetch("", 429);
  await assert.rejects(understandStory("গল্প", topics, { apiKey: "k", models: ["m"], zdr: false }, busy.fetcher), /429/);
});

test("কী না থাকলে AI বন্ধ", () => {
  assert.equal(aiConfigFromEnv({} as NodeJS.ProcessEnv), null);
  assert.deepEqual(aiConfigFromEnv({ OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "a, b" } as unknown as NodeJS.ProcessEnv)?.models, ["a", "b"]);
});

test("নির্দেশের ভেতরে ধারা বা শাস্তি যায় না, আর আকার সীমার মধ্যে থাকে", () => {
  for (const [prompt, limit] of [[buildTopicPrompt(topics), 7_000], ...topics.map((t) => [buildFormPrompt(t), 3_000])] as [string, number][]) {
    assert.doesNotMatch(prompt, /pc-|crpc-|nsa-|দণ্ডবিধি/);
    assert.ok(prompt.length < limit, String(prompt.length));
  }
});
