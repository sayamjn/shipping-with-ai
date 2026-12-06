import { readFileSync } from "node:fs";
import type { Case } from "./types.ts";

export const OWNER = "Me";

export const loadCases = (): ReadonlyArray<Case> =>
  readFileSync(new URL("../data/cases.jsonl", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line));
