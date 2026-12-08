import { mkdirSync, writeFileSync } from "node:fs";
import { loadCases } from "./data.ts";
import { runEval, setupsOf } from "./evaluate.ts";
import { FIELDS } from "./grade.ts";
import { groqModel } from "./groq.ts";
import { gradesOf, setupTotals, usageRows, wrongLines } from "./report.ts";
import { scriptedModel } from "./scripted.ts";

export const MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];

const pickModels = () => {
  const key = process.env.GROQ_API_KEY;
  if (process.argv.includes("--offline") || !key) return [scriptedModel("big"), scriptedModel("small")];
  return MODELS.map((model) => groqModel(key, model));
};

const cases = loadCases();
const models = pickModels();
console.log(`a real run makes ${models.length * cases.length} model calls, one after another: ${cases.length} per model`);
const run = await runEval(models, cases);
const setups = setupsOf(run, cases);

console.log(`parser: ${run.parser}; ${run.cases} SMS: ${run.transactions} transactions, ${run.cases - run.transactions} not`);
console.table(
  setups.map((setup) => {
    const totals = setupTotals(gradesOf(setup, cases));
    return {
      setup: setup.name,
      right: totals.right,
      "wrong type": totals.wrongType,
      "wrong amount": totals.wrongAmount,
      missed: totals.missed,
      "right nulls": totals.rightNull,
      phantom: totals.phantom,
      "bad replies": totals.badReplies,
      "failed calls": totals.failedCalls,
      ...Object.fromEntries(FIELDS.map((field) => [field, (totals as Record<string, number>)[field]])),
    };
  }),
);
console.table(usageRows(run));
const wrong = wrongLines(setups, cases);
console.log(`\nevery money answer that was not right\n${wrong.length ? wrong.join("\n") : "  none"}`);

mkdirSync(new URL("../results/", import.meta.url), { recursive: true });
const file = new URL(`../results/${new Date().toISOString().replace(/[:.]/g, "-")}.json`, import.meta.url);
writeFileSync(file, JSON.stringify(run, null, 2));
console.log(`\nsaved ${file.pathname}`);
