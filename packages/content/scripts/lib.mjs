import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const STATUSES = ["draft", "sample", "published"];

export function load() {
  const categories = JSON.parse(readFileSync(join(root, "categories.json"), "utf8"));
  const exam = JSON.parse(readFileSync(join(root, "exam-config.json"), "utf8"));
  const questions = readdirSync(join(root, "questions"))
    .filter((f) => f.endsWith(".json"))
    .sort()
    .flatMap((f) => JSON.parse(readFileSync(join(root, "questions", f), "utf8")).map((q) => ({ ...q, _file: f })));
  return { categories, exam, questions };
}

const hasText = (v) => typeof v === "string" && v.trim().length > 0;

export function validate({ categories, exam, questions }) {
  const errors = [];
  const catIds = new Set(categories.map((c) => c.id));
  const seen = new Set();
  if (!Array.isArray(exam.presets) || !exam.presets.length) errors.push("exam-config.json: needs at least one preset");
  for (const p of exam.presets ?? []) {
    for (const k of ["questionCount", "timeLimitMinutes", "passPercent"]) {
      if (!Number.isFinite(p[k]) || p[k] <= 0) errors.push(`exam-config.json: preset ${p.id} ${k} must be a positive number`);
    }
  }
  for (const q of questions) {
    const at = `${q._file} ${q.id ?? "(no id)"}`;
    const err = (m) => errors.push(`${at}: ${m}`);
    if (!hasText(q.id)) err("missing id");
    else if (seen.has(q.id)) err("duplicate id");
    else seen.add(q.id);
    if (!catIds.has(q.category)) err(`unknown category "${q.category}"`);
    if (!STATUSES.includes(q.status)) err(`status must be one of ${STATUSES.join(", ")}`);
    const live = q.status !== "draft";
    const langs = live ? ["tl", "en"] : ["tl"];
    for (const l of langs) {
      if (!hasText(q.stem?.[l])) err(`stem.${l} is empty`);
      if (q.explanation && !hasText(q.explanation[l])) err(`explanation.${l} is empty`);
    }
    if (!Array.isArray(q.choices) || q.choices.length < 2 || q.choices.length > 4) err("needs 2 to 4 choices");
    else q.choices.forEach((c, i) => langs.forEach((l) => hasText(c?.[l]) || err(`choices[${i}].${l} is empty`)));
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.choices?.length ?? 0)) err("answer index out of range");
    if (q.sign && !existsSync(join(root, "signs", q.sign))) err(`sign file signs/${q.sign} not found`);
    if (q.status === "published" && !hasText(q.source)) err("published questions need a source");
  }
  return errors;
}
