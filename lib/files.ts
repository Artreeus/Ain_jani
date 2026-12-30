// content/ ফোল্ডারের লেখা পড়ে। seed, পরীক্ষা আর eval এটা ব্যবহার করে; সাইট নিজে ডাটাবেজ থেকে পড়ে।
import { readFileSync } from "node:fs";
import type { Drill, Fact, PaperKind, PoliceCard, Section, Stage, Term, Topic } from "./types.ts";

const read = (file: string) => JSON.parse(readFileSync(new URL(`../content/${file}`, import.meta.url), "utf8"));

export const SECTION_FILES = ["penal-code", "women-children", "daily-life", "others", "procedure"];

export const loadSections = (): Section[] => SECTION_FILES.flatMap((name) => read(`sections/${name}.json`));
export const loadTopics = (): Topic[] => (read("order.json") as string[]).map((id) => read(`topics/${id}.json`));
export const loadFacts = (): Fact[] => read("facts.json");
export const loadCards = (): PoliceCard[] => read("cards.json");
export const loadPapers = (): PaperKind[] => read("papers.json");
export const loadTerms = (): Term[] => read("terms.json");
export const loadStages = (): Stage[] => read("stages.json");
export const loadDrills = (): Drill[] => read("drills.json");
