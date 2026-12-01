import { parseDueTs } from "./due.ts";
import { istDate, parseReply, quoteInOwnWords, validIsoDate, type Parsed } from "./parse.ts";
import { NOW, type Task } from "./prompts.ts";
import type { Case } from "./types.ts";

export type Decision = { due: string | null; rawDue: unknown; dropped?: string };

export type Setup = { name: string; task: Task; decide: (item: Case, parsed: Parsed) => Decision };

const asIso = (_item: Case, parsed: Parsed): Decision => ({ due: validIsoDate(parsed.due), rawDue: parsed.due });

const quoteChecked = (item: Case, parsed: Parsed): Decision => {
  const due = validIsoDate(parsed.due);
  if (!due || quoteInOwnWords(item, parsed.dueQuote)) return { due, rawDue: parsed.due };
  return { due: null, rawDue: parsed.due, dropped: `quote not in my message: ${JSON.stringify(parsed.dueQuote)}` };
};

const botParser = (_item: Case, parsed: Parsed): Decision => {
  const phrase = typeof parsed.due === "string" ? parsed.due : null;
  const ts = parseDueTs(phrase, Date.parse(NOW));
  return { due: ts === null ? null : istDate(ts), rawDue: parsed.due };
};

export const SETUPS: ReadonlyArray<Setup> = [
  { name: "date required", task: "required", decide: asIso },
  { name: "date or null", task: "nullable", decide: asIso },
  { name: "date or null + quote check", task: "quoted", decide: quoteChecked },
  { name: "phrase + my bot's parser", task: "phrase", decide: botParser },
];
