import { useSyncExternalStore } from "react";
import type { Lang } from "./bank";

/** Everything is saved on the device. Sign-in and sync come later. */
const KEY = "rr:v1";
const DAY = 86_400_000;
/** Leitner boxes 1–5: days until a card is due again. */
const INTERVALS = [0, 1, 3, 7, 14];

export type Card = {
  box: number;
  due: number;
  right: number;
  wrong: number;
  last: "right" | "wrong";
  at: number;
};

export type ExamItem = { id: string; picked: number | null };

export type ExamRecord = {
  id: string;
  at: number;
  durationSec: number;
  total: number;
  score: number;
  passPercent: number;
  passed: boolean;
  perCat: Record<string, { right: number; total: number }>;
  items: ExamItem[];
};

export type State = {
  lang: Lang;
  cards: Record<string, Card>;
  exams: ExamRecord[];
  days: string[];
  lastCategory?: string;
  saved: string[];
};

const empty = (): State => ({ lang: "tl", cards: {}, exams: [], days: [], saved: [] });

let state: State | null = null;
const listeners = new Set<() => void>();

function read(): State {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}

export function getState(): State {
  if (!state) state = read();
  return state;
}

export function setState(fn: (s: State) => State) {
  state = fn(getState());
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep in memory */
  }
  listeners.forEach((l) => l());
  window.dispatchEvent(new Event("rr:change"));
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = read();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useStore(): State {
  return useSyncExternalStore(subscribe, getState, getState);
}

export const today = () => new Date().toLocaleDateString("en-CA");

function nextCard(prev: Card | undefined, correct: boolean, now: number): Card {
  const box = correct ? Math.min(5, (prev?.box ?? 1) + 1) : 1;
  return {
    box,
    due: now + INTERVALS[box - 1] * DAY,
    right: (prev?.right ?? 0) + (correct ? 1 : 0),
    wrong: (prev?.wrong ?? 0) + (correct ? 0 : 1),
    last: correct ? "right" : "wrong",
    at: now,
  };
}

function withDay(days: string[]) {
  const d = today();
  return days.includes(d) ? days : [...days, d].slice(-120);
}

export function recordAnswers(results: { id: string; correct: boolean }[]) {
  const now = Date.now();
  setState((s) => {
    const cards = { ...s.cards };
    for (const r of results) cards[r.id] = nextCard(cards[r.id], r.correct, now);
    return { ...s, cards, days: withDay(s.days) };
  });
}

export const recordAnswer = (id: string, correct: boolean) => recordAnswers([{ id, correct }]);

export function saveExam(rec: ExamRecord, results: { id: string; correct: boolean }[]) {
  recordAnswers(results);
  setState((s) => ({ ...s, exams: [rec, ...s.exams].slice(0, 50) }));
}

export const setLang = (lang: Lang) => setState((s) => ({ ...s, lang }));
export const toggleSaved = (id: string) =>
  setState((s) => ({ ...s, saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] }));

export const setLastCategory = (id: string) => setState((s) => ({ ...s, lastCategory: id }));

export function streak(days: string[]): number {
  const set = new Set(days);
  const d = new Date();
  if (!set.has(today())) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(d.toLocaleDateString("en-CA"))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export const isDue = (c: Card | undefined, now = Date.now()) => !!c && c.due <= now;
export const mistakeIds = (s: State) => Object.keys(s.cards).filter((id) => s.cards[id].last === "wrong");
export const dueCount = (s: State) => Object.values(s.cards).filter((c) => isDue(c)).length;

/** Ask the browser not to clear saved progress (Safari drops it after about 7 days unused otherwise). */
export function askPersist() {
  try {
    navigator.storage?.persist?.();
  } catch {
    /* not supported */
  }
}
