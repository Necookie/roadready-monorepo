import { u } from "./paths";
import { useEffect, useState } from "react";

export type Lang = "tl" | "en";
export type Text = Record<Lang, string>;

export type Question = {
  id: string;
  category: string;
  status: "sample" | "published";
  stem: Text;
  choices: Text[];
  answer: number;
  explanation?: Text;
  sign?: string;
};

export type Category = Text & { id: string; illustration: string };

export type ExamPreset = Text & {
  id: string;
  questionCount: number;
  timeLimitMinutes: number;
  passPercent: number;
};

export type ExamConfig = {
  confirmed: boolean;
  presets: ExamPreset[];
};

export type Bank = {
  version: string;
  categories: Category[];
  exam: ExamConfig;
  questions: Question[];
};

let cache: Bank | null = null;
let pending: Promise<Bank> | null = null;

export function loadBank(): Promise<Bank> {
  if (cache) return Promise.resolve(cache);
  pending ??= fetch(u("/bank.json"))
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<Bank>;
    })
    .then((b) => (cache = b))
    .catch((e) => {
      pending = null;
      throw e;
    });
  return pending;
}

export function useBank() {
  const [bank, setBank] = useState<Bank | null>(cache);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (bank) return;
    setError(null);
    loadBank().then(setBank, setError);
  }, [attempt, bank]);
  return { bank, error, retry: () => setAttempt((n) => n + 1) };
}

/** Choices keep the order of the real exam (A, B, C). */
export const inOrder = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Random order of indexes. */
export function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function shuffle<T>(list: T[]): T[] {
  return shuffled(list.length).map((i) => list[i]);
}
