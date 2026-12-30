import type { Topic } from "./types";

/** লেখা থেকে ঘটনা ধরতে যতটুকু লাগে। করণীয় আর প্রমাণ শুধু শুরুর পাতায় লাগে, তাই বাকি পাতায় ফোনে পাঠানো হয় না। */
export const slimTopics = (topics: Topic[]): Topic[] =>
  topics.map(({ id, door, group, title, short, keywords, questions, rules, notes }) => ({
    id, door, group, title, short, keywords, questions, rules, notes: notes.filter((n) => n.urgent), steps: [], evidence: [],
  }));
