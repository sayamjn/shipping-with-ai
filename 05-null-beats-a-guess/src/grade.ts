import type { Decision } from "./setups.ts";
import type { Case } from "./types.ts";

export type Verdict = "right date" | "wrong date" | "missed" | "right null" | "invented" | "error";

export type Grade = {
  id: string;
  group: Case["group"];
  expected: string | null;
  due: string | null;
  rawDue: unknown;
  verdict: Verdict;
  overdue: boolean;
  dropped?: string;
  reply?: string;
  error?: string;
};

export const TODAY = "2026-12-01";

const verdictFor = (expected: string | null, due: string | null): Verdict => {
  if (expected === null) return due === null ? "right null" : "invented";
  if (due === null) return "missed";
  return due === expected ? "right date" : "wrong date";
};

export const gradeDecision = (item: Case, decision: Decision, reply?: string): Grade => {
  const verdict = verdictFor(item.due, decision.due);
  const falseDate = verdict === "invented" || verdict === "wrong date";
  return {
    id: item.id,
    group: item.group,
    expected: item.due,
    due: decision.due,
    rawDue: decision.rawDue,
    verdict,
    overdue: falseDate && decision.due !== null && decision.due < TODAY,
    ...(decision.dropped ? { dropped: decision.dropped } : {}),
    ...(reply === undefined ? {} : { reply }),
  };
};

export const gradeError = (item: Case, error: string): Grade => ({
  id: item.id,
  group: item.group,
  expected: item.due,
  due: null,
  rawDue: null,
  verdict: "error",
  overdue: false,
  error,
});
