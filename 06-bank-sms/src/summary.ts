import { readFileSync } from "node:fs";
import { loadCases } from "./data.ts";
import { setupsOf, type EvalRun } from "./evaluate.ts";
import { FIELDS } from "./grade.ts";
import { GROUPS, gradesOf, groupRight, setupTotals, usageRows } from "./report.ts";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("usage: npm run summary -- results/<run>.json [more runs]");
  process.exit(1);
}

const cases = loadCases();
const runs: ReadonlyArray<EvalRun> = files.map((file) => JSON.parse(readFileSync(file, "utf8")));
const setupsByRun = runs.map((run) => setupsOf(run, cases));
const names = setupsByRun[0].map((setup) => setup.name);
const totals = setupsByRun.map((setups) => setups.map((setup) => setupTotals(gradesOf(setup, cases))));
const per = (idx: number, pick: (row: ReturnType<typeof setupTotals>) => number) => totals.map((run) => pick(run[idx])).join(" / ");
const transactions = runs[0].transactions;
const others = runs[0].cases - transactions;

console.log(`runs: ${files.join(", ")}`);
console.log(`parser: ${runs[0].parser}; models: ${[...new Set(runs.flatMap((run) => run.models.map((model) => model.model)))].join(", ")}\n`);
console.log(`| Setup | Right (of ${transactions}) | Wrong type | Wrong amount | Missed | Right nulls (of ${others}) | Phantom transactions | Bad replies | Failed calls | LLM calls per run |`);
console.log("| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |");
names.forEach((name, idx) => {
  const setup = setupsByRun[0][idx];
  const calls = name === "parser" ? 0 : (setup.fallbacks ?? runs[0].cases);
  console.log(`| ${name} | ${per(idx, (t) => t.right)} | ${per(idx, (t) => t.wrongType)} | ${per(idx, (t) => t.wrongAmount)} | ${per(idx, (t) => t.missed)} | ${per(idx, (t) => t.rightNull)} | ${per(idx, (t) => t.phantom)} | ${per(idx, (t) => t.badReplies)} | ${per(idx, (t) => t.failedCalls)} | ${calls} |`);
});

console.log(`\nOther fields right, on the ${transactions} transactions\n`);
console.log(`| Setup | ${FIELDS.join(" | ")} |`);
console.log(`| :--- | ${FIELDS.map(() => ":---").join(" | ")} |`);
names.forEach((name, idx) => console.log(`| ${name} | ${FIELDS.map((field) => per(idx, (t) => (t as Record<string, number>)[field])).join(" | ")} |`));

console.log(`\nRight by group, runs ${runs.map((_, idx) => idx + 1).join(" / ")}\n`);
console.log(`| Setup | ${GROUPS.map((group) => `${group} (${cases.filter((item) => item.group === group).length})`).join(" | ")} |`);
console.log(`| :--- | ${GROUPS.map(() => ":---").join(" | ")} |`);
names.forEach((name, idx) =>
  console.log(`| ${name} | ${GROUPS.map((group) => setupsByRun.map((setups) => groupRight(gradesOf(setups[idx], cases), group)).join(" / ")).join(" | ")} |`),
);

console.log(`\nTokens and rate limit waits, runs ${runs.map((_, idx) => idx + 1).join(" / ")}\n`);
console.log("| Model | Input tokens | Output tokens | Thinking tokens | Waited on rate limits (s) |");
console.log("| :--- | :--- | :--- | :--- | :--- |");
runs[0].models.forEach((model, idx) => {
  const rows = runs.map((run) => usageRows(run)[idx]);
  const join = (key: keyof (typeof rows)[number]) => rows.map((row) => row[key]).join(" / ");
  console.log(`| ${model.model} | ${join("input tokens")} | ${join("output tokens")} | ${join("thinking tokens")} | ${join("waited on rate limits (s)")} |`);
});
