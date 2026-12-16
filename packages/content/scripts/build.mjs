import { mkdirSync, writeFileSync, cpSync } from "node:fs";
import { join } from "node:path";
import { load, validate, root } from "./lib.mjs";

const data = load();
const errors = validate(data);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const web = join(root, "..", "..", "apps", "web", "public");
mkdirSync(web, { recursive: true });

const questions = data.questions
  .filter((q) => q.status !== "draft")
  .map(({ _file, source, verified, ...q }) => q);

const bank = {
  version: new Date().toISOString().slice(0, 10),
  categories: data.categories,
  exam: data.exam,
  questions,
};
writeFileSync(join(web, "bank.json"), JSON.stringify(bank));
cpSync(join(root, "signs"), join(web, "signs"), { recursive: true });
console.log(`bank.json: ${questions.length} questions, version ${bank.version}`);
