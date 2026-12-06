import type { Decision } from "./grade.ts";
import { validIsoDate, type Parsed } from "./parse.ts";
import type { Task } from "./prompts.ts";
import { STRING_DUE, STRING_OR_NULL_DUE } from "./schemas.ts";
import type { Case, JsonSchema } from "./types.ts";

export type Setup = { name: string; task: Task; schema: JsonSchema; decide: (item: Case, parsed: Parsed) => Decision };

const asIso = (_item: Case, parsed: Parsed): Decision => ({ due: validIsoDate(parsed.due), rawDue: parsed.due });

export const SETUPS: ReadonlyArray<Setup> = [
  { name: "strict string", task: "required", schema: STRING_DUE, decide: asIso },
  { name: "strict string or null", task: "required", schema: STRING_OR_NULL_DUE, decide: asIso },
  { name: "strict string or null + prompt allows null", task: "nullable", schema: STRING_OR_NULL_DUE, decide: asIso },
];
