import { mkdirSync, writeFileSync } from "node:fs";
import { loadCases } from "./data.ts";
import { runEval } from "./evaluate.ts";
import { groqModel } from "./groq.ts";
import { groupRows, setupRows, usageRows, wrongLines } from "./report.ts";
import { scriptedModel } from "./scripted.ts";
import { SETUPS } from "./setups.ts";

const pickModel = () => {
  if (process.argv.includes("--offline")) return scriptedModel();
  if (process.env.GROQ_API_KEY) return groqModel(process.env.GROQ_API_KEY);
  return scriptedModel();
};

console.log(`a real run makes ${SETUPS.length * loadCases().length} model calls, one after another: ${loadCases().length} per setup`);
const run = await runEval(pickModel());

console.log(`model: ${run.model}, ${run.cases} chats: ${run.withDate} with a due date, ${run.withoutDate} without`);
console.log("\nper setup, scored in code");
console.table(setupRows(run));
console.log("right answers by group");
console.table(groupRows(run));
console.table(usageRows(run));
const wrong = wrongLines(run);
console.log(`\nevery answer that was not right\n${wrong.length ? wrong.join("\n") : "  none"}`);

mkdirSync(new URL("../results/", import.meta.url), { recursive: true });
const file = new URL(`../results/${new Date().toISOString().replace(/[:.]/g, "-")}.json`, import.meta.url);
writeFileSync(file, JSON.stringify(run, null, 2));
console.log(`\nsaved ${file.pathname}`);
