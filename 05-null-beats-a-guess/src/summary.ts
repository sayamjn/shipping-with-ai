import { readFileSync } from "node:fs";
import type { EvalRun } from "./evaluate.ts";
import { GROUPS, setupTotals } from "./report.ts";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("usage: npm run summary -- results/<run>.json [more runs]");
  process.exit(1);
}

const runs: ReadonlyArray<EvalRun> = files.map((file) => JSON.parse(readFileSync(file, "utf8")));
const names = runs[0].setups.map((result) => result.setup);
const find = (run: EvalRun, name: string) => run.setups.find((result) => result.setup === name)!;
const per = (name: string, pick: (totals: ReturnType<typeof setupTotals>) => number) => runs.map((run) => pick(setupTotals(find(run, name)))).join(" / ");

console.log(`runs: ${files.join(", ")}`);
console.log(`models: ${[...new Set(runs.map((run) => run.model))].join(", ")}\n`);
console.log(`| Setup | Right dates (of ${runs[0].withDate}) | Wrong dates | Missed dates | Right nulls (of ${runs[0].withoutDate}) | Invented dates | False dates already overdue | Dropped by code | Errors |`);
console.log("| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |");
names.forEach((name) =>
  console.log(
    `| ${name} | ${per(name, (t) => t.rightDate)} | ${per(name, (t) => t.wrongDate)} | ${per(name, (t) => t.missed)} | ${per(name, (t) => t.rightNull)} | ${per(name, (t) => t.invented)} | ${per(name, (t) => t.overdue)} | ${per(name, (t) => t.dropped)} | ${per(name, (t) => t.errors)} |`,
  ),
);

console.log(`\nRight answers by group, runs ${runs.map((_, idx) => idx + 1).join(" / ")}\n`);
console.log(`| Group | ${names.join(" | ")} |`);
console.log(`| :--- | ${names.map(() => ":---").join(" | ")} |`);
GROUPS.forEach((group) => {
  const size = runs[0].setups[0].grades.filter((grade) => grade.group === group).length;
  const cell = (name: string) =>
    runs.map((run) => find(run, name).grades.filter((grade) => grade.group === group && (grade.verdict === "right date" || grade.verdict === "right null")).length).join(" / ");
  console.log(`| ${group} (${size}) | ${names.map(cell).join(" | ")} |`);
});
