"use client";

import type { Fact } from "./useStory";

/** লেখা থেকে যা ধরা হয়েছে। ভুল হলে চাপলেই মুছে যায়, তখন প্রশ্নটা আবার আসে আর নম্বর বদলায়। */
export function Facts({ facts, forget }: { facts: Fact[]; forget: (question: string) => void }) {
  if (!facts.length) return null;
  return (
    <section className="facts">
      <h2>লেখা থেকে যা বুঝেছি</h2>
      <ul>
        {facts.map(({ question, labels }) => (
          <li key={question.id}>
            <button type="button" onClick={() => forget(question.id)}>
              <small>{question.text}</small>
              {labels.join(", ")}
              <span className="sr">. ভুল হলে মুছুন</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="small">ভুল হলে চেপে মুছে দিন, নম্বর নিজে থেকে বদলাবে।</p>
    </section>
  );
}
