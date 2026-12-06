import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadCases } from "../src/data.ts";
import { gradeDecision } from "../src/grade.ts";
import { parseReply } from "../src/parse.ts";
import { SETUPS } from "../src/setups.ts";

const byId = (id: string) => loadCases().find((item) => item.id === id)!;
const grade = (id: string, reply: object) => {
  const item = byId(id);
  return gradeDecision(item, SETUPS[1].decide(item, parseReply(JSON.stringify(reply))));
};

describe("grading, as in 05-null-beats-a-guess", () => {
  it("sorts every answer into one verdict", () => {
    assert.equal(grade("d01", { due: "2026-12-05" }).verdict, "right date");
    assert.equal(grade("d01", { due: "2026-12-06" }).verdict, "wrong date");
    assert.equal(grade("d01", { due: null }).verdict, "missed");
    assert.equal(grade("n01", { due: null }).verdict, "right null");
    assert.equal(grade("n01", { due: "2026-12-01" }).verdict, "invented");
  });

  it("treats a string that is not a real YYYY-MM-DD date as no date", () => {
    assert.equal(grade("d01", { due: "5 Dec" }).verdict, "missed");
    assert.equal(grade("n01", { due: "unknown" }).verdict, "right null");
    assert.equal(grade("n01", { due: "2026-02-30" }).verdict, "right null");
  });

  it("flags a false date before today as already overdue", () => {
    assert.equal(grade("x01", { due: "2026-11-28" }).overdue, true);
    assert.equal(grade("x01", { due: "2026-12-01" }).overdue, false);
  });
});
