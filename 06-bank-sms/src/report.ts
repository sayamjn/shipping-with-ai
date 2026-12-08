import { loadCases } from "./data.ts";
import type { EvalRun, Setup } from "./evaluate.ts";
import { FIELDS, gradeAnswer, type Grade, type Verdict } from "./grade.ts";
import type { Case } from "./types.ts";

export const GROUPS = ["upi debit", "upi credit", "card", "transfer", "wallet", "tricky", "not a transaction"] as const;

const count = (grades: ReadonlyArray<Grade>, verdict: Verdict) => grades.filter((grade) => grade.verdict === verdict).length;

export const gradesOf = (setup: Setup, cases: ReadonlyArray<Case> = loadCases()) => setup.answers.map((answer, idx) => gradeAnswer(cases[idx], answer));

export const setupTotals = (grades: ReadonlyArray<Grade>) => ({
  right: count(grades, "right"),
  wrongType: count(grades, "wrong type"),
  wrongAmount: count(grades, "wrong amount"),
  missed: count(grades, "missed"),
  rightNull: count(grades, "right null"),
  phantom: count(grades, "phantom"),
  badReplies: count(grades, "bad reply"),
  failedCalls: count(grades, "failed call"),
  ...Object.fromEntries(FIELDS.map((field) => [field, grades.filter((grade) => grade.fields?.[field]).length])),
});

export const groupRight = (grades: ReadonlyArray<Grade>, group: string) =>
  grades.filter((grade) => grade.group === group && (grade.verdict === "right" || grade.verdict === "right null")).length;

export const usageRows = (run: EvalRun) =>
  run.models.map((result) => ({
    model: result.model,
    "input tokens": result.usage.reduce((sum, usage) => sum + usage.inputTokens, 0),
    "output tokens": result.usage.reduce((sum, usage) => sum + usage.outputTokens, 0),
    "thinking tokens": result.usage.reduce((sum, usage) => sum + (usage.thinkingTokens ?? 0), 0),
    "waited on rate limits (s)": Math.round(result.waitedMs / 1000),
  }));

export const wrongLines = (setups: ReadonlyArray<Setup>, cases: ReadonlyArray<Case> = loadCases()) =>
  setups.flatMap((setup) =>
    gradesOf(setup, cases)
      .filter((grade) => grade.verdict !== "right" && grade.verdict !== "right null")
      .map((grade, _idx, _all) => {
        const answer = setup.answers.find((item) => item.id === grade.id);
        const label = cases.find((item) => item.id === grade.id)?.label;
        const got = answer?.extraction ? `${answer.extraction.type} ${answer.extraction.amount}` : `error ${answer?.error}`;
        return `  ${setup.name} ${grade.id}: ${grade.verdict}, expected ${label?.type} ${label?.amount}, got ${got}`;
      }),
  );
