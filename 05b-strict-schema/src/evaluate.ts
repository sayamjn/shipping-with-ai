import { loadCases } from "./data.ts";
import { gradeDecision, gradeError } from "./grade.ts";
import { parseReply } from "./parse.ts";
import { SYSTEM, userMessage } from "./prompts.ts";
import { mapSequential } from "./sequential.ts";
import { SETUPS, type Setup } from "./setups.ts";
import type { Case, Model, Usage } from "./types.ts";

const trace = process.env.TRACE_LIVE === "1";

const runCase = async (model: Model, setup: Setup, item: Case) => {
  try {
    const reply = await model.generate({ system: SYSTEM, turns: [{ role: "user", text: userMessage(item, setup.task) }], schema: setup.schema });
    const grade = gradeDecision(item, setup.decide(item, parseReply(reply.text)), reply.text);
    if (trace) console.log(`${setup.name} ${item.id}: ${grade.verdict} (${JSON.stringify(grade.rawDue)} -> ${grade.due})`);
    return { grade, usage: reply.usage, waitedMs: reply.waitedMs ?? 0 };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { grade: gradeError(item, message), usage: { inputTokens: 0, outputTokens: 0 } as Usage, waitedMs: 0 };
  }
};

const runSetup = async (model: Model, setup: Setup, cases: ReadonlyArray<Case>) => {
  const results = await mapSequential(cases, (item) => runCase(model, setup, item));
  return {
    setup: setup.name,
    task: setup.task,
    grades: results.map((result) => result.grade),
    usage: results.map((result) => result.usage),
    waitedMs: results.reduce((sum, result) => sum + result.waitedMs, 0),
  };
};

export type SetupRun = Awaited<ReturnType<typeof runSetup>>;

export const runEval = async (model: Model, cases: ReadonlyArray<Case> = loadCases(), setups: ReadonlyArray<Setup> = SETUPS) => ({
  model: model.name,
  startedAt: new Date().toISOString(),
  cases: cases.length,
  withDate: cases.filter((item) => item.due !== null).length,
  withoutDate: cases.filter((item) => item.due === null).length,
  setups: await mapSequential(setups, (setup) => runSetup(model, setup, cases)),
});

export type EvalRun = Awaited<ReturnType<typeof runEval>>;
