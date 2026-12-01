import type { EvalRun, SetupRun } from "./evaluate.ts";
import type { Grade, Verdict } from "./grade.ts";

export const GROUPS = ["absolute", "relative", "none", "vague", "distractor"] as const;

const count = (grades: ReadonlyArray<Grade>, verdict: Verdict) => grades.filter((grade) => grade.verdict === verdict).length;

export const setupTotals = (result: SetupRun) => ({
  rightDate: count(result.grades, "right date"),
  wrongDate: count(result.grades, "wrong date"),
  missed: count(result.grades, "missed"),
  rightNull: count(result.grades, "right null"),
  invented: count(result.grades, "invented"),
  overdue: result.grades.filter((grade) => grade.overdue).length,
  dropped: result.grades.filter((grade) => grade.dropped).length,
  errors: count(result.grades, "error"),
});

export const setupRows = (run: EvalRun) =>
  run.setups.map((result) => {
    const totals = setupTotals(result);
    return {
      setup: result.setup,
      "right dates": `${totals.rightDate}/${run.withDate}`,
      "wrong dates": totals.wrongDate,
      "missed dates": totals.missed,
      "right nulls": `${totals.rightNull}/${run.withoutDate}`,
      "invented dates": totals.invented,
      "false dates already overdue": totals.overdue,
      "dropped by code": totals.dropped,
      errors: totals.errors,
    };
  });

export const groupRows = (run: EvalRun) =>
  GROUPS.map((group) => ({
    group,
    ...Object.fromEntries(
      run.setups.map((result) => {
        const grades = result.grades.filter((grade) => grade.group === group);
        const right = grades.filter((grade) => grade.verdict === "right date" || grade.verdict === "right null").length;
        return [result.setup, `${right}/${grades.length}`];
      }),
    ),
  }));

export const usageRows = (run: EvalRun) =>
  run.setups.map((result) => ({
    setup: result.setup,
    "input tokens": result.usage.reduce((sum, usage) => sum + usage.inputTokens, 0),
    "output tokens": result.usage.reduce((sum, usage) => sum + usage.outputTokens, 0),
    "thinking tokens": result.usage.reduce((sum, usage) => sum + (usage.thinkingTokens ?? 0), 0),
    "waited on rate limits (s)": Math.round(result.waitedMs / 1000),
  }));

export const wrongLines = (run: EvalRun) =>
  run.setups.flatMap((result) =>
    result.grades
      .filter((grade) => grade.verdict !== "right date" && grade.verdict !== "right null")
      .map((grade) => `  ${result.setup} ${grade.id}: ${grade.verdict}, expected ${grade.expected}, got ${grade.due} (model said ${JSON.stringify(grade.rawDue)})${grade.dropped ? `, ${grade.dropped}` : ""}${grade.error ? `, ${grade.error}` : ""}`),
  );
