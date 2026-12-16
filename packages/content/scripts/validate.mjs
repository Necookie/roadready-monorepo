import { load, validate } from "./lib.mjs";

const data = load();
const errors = validate(data);
const counts = data.questions.reduce((a, q) => ((a[q.status] = (a[q.status] ?? 0) + 1), a), {});
console.log(`${data.questions.length} questions`, counts);
if (errors.length) {
  console.error(errors.map((e) => `  - ${e}`).join("\n"));
  console.error(`\n${errors.length} problem(s) found`);
  process.exit(1);
}
console.log("Question bank is valid");
