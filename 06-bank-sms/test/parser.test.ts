import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { loadCases } from "../src/data.ts";
import { gradeAnswer } from "../src/grade.ts";
import { parserAnswer } from "../src/parser.ts";

const snapshot = JSON.parse(readFileSync(new URL("./parser-snapshot.json", import.meta.url), "utf8"));

describe("parser snapshot", () => {
  it("gives the same answer and verdict on every SMS as when the cases were frozen", () => {
    const now = loadCases().map((item) => {
      const answer = parserAnswer(item);
      return { id: item.id, verdict: gradeAnswer(item, answer).verdict, ...answer.extraction };
    });
    assert.deepEqual(now, snapshot);
  });
});
