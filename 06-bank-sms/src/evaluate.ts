import { withChecks, needsFallback } from "./checks.ts";
import { loadCases } from "./data.ts";
import { PARSER, parserAnswer } from "./parser.ts";
import { SCHEMA, SYSTEM, userMessage } from "./prompt.ts";
import { parseReply } from "./reply.ts";
import { mapSequential } from "./sequential.ts";
import type { Answer, Case, Model, Usage } from "./types.ts";

const trace = process.env.TRACE_LIVE === "1";
const NO_USAGE: Usage = { inputTokens: 0, outputTokens: 0 };

const ask = async (model: Model, item: Case) => {
  try {
    const reply = await model.generate({ system: SYSTEM, user: userMessage(item.sms), schema: SCHEMA });
    const parsed = parseReply(reply.text);
    const answer: Answer = parsed.ok
      ? { id: item.id, extraction: parsed.extraction, reply: reply.text }
      : { id: item.id, extraction: null, reply: reply.text, error: parsed.reason };
    if (trace) console.log(`${model.name} ${item.id}: ${reply.text}`);
    return { answer, usage: reply.usage, waitedMs: reply.waitedMs ?? 0 };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (trace) console.log(`${model.name} ${item.id}: error ${message}`);
    return { answer: { id: item.id, extraction: null, error: message }, usage: NO_USAGE, waitedMs: 0 };
  }
};

const runModel = async (model: Model, cases: ReadonlyArray<Case>) => {
  const results = await mapSequential(cases, (item) => ask(model, item));
  return {
    model: model.name,
    answers: results.map((result) => result.answer),
    usage: results.map((result) => result.usage),
    waitedMs: results.reduce((sum, result) => sum + result.waitedMs, 0),
  };
};

export const runEval = async (models: ReadonlyArray<Model>, cases: ReadonlyArray<Case> = loadCases()) => ({
  startedAt: new Date().toISOString(),
  parser: PARSER,
  cases: cases.length,
  transactions: cases.filter((item) => item.label.type !== null).length,
  parserAnswers: cases.map(parserAnswer),
  models: await mapSequential(models, (model) => runModel(model, cases)),
});

export type EvalRun = Awaited<ReturnType<typeof runEval>>;

export type Setup = { name: string; answers: ReadonlyArray<Answer>; fallbacks?: number };

export const setupsOf = (run: EvalRun, cases: ReadonlyArray<Case> = loadCases()): ReadonlyArray<Setup> => {
  const parser = run.parserAnswers;
  const perModel = run.models.flatMap((result) => {
    const checked = result.answers.map((answer, idx) => withChecks(cases[idx], answer));
    const fallback = parser.map((answer, idx) => (needsFallback(answer) ? checked[idx] : answer));
    return [
      { name: result.model, answers: result.answers },
      { name: `${result.model} + checks`, answers: checked },
      { name: `parser, then ${result.model} + checks`, answers: fallback, fallbacks: parser.filter(needsFallback).length },
    ];
  });
  return [{ name: "parser", answers: parser }, ...perModel];
};
