import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadCases } from "../src/data.ts";
import { gradeDecision } from "../src/grade.ts";
import { parseReply } from "../src/parse.ts";
import { SETUPS } from "../src/setups.ts";

const byId = (id: string) => loadCases().find((item) => item.id === id)!;
const setup = (name: string) => SETUPS.find((item) => item.name === name)!;
const grade = (setupName: string, id: string, reply: object) => {
  const item = byId(id);
  return gradeDecision(item, setup(setupName).decide(item, parseReply(JSON.stringify(reply))));
};

describe("grading", () => {
  it("sorts every answer into one verdict", () => {
    assert.equal(grade("date or null", "d01", { due: "2026-12-05" }).verdict, "right date");
    assert.equal(grade("date or null", "d01", { due: "2026-12-06" }).verdict, "wrong date");
    assert.equal(grade("date or null", "d01", { due: null }).verdict, "missed");
    assert.equal(grade("date or null", "n01", { due: null }).verdict, "right null");
    assert.equal(grade("date or null", "n01", { due: "2026-12-01" }).verdict, "invented");
  });

  it("treats a date that is not YYYY-MM-DD as no date", () => {
    assert.equal(grade("date required", "d01", { due: "5 Dec" }).verdict, "missed");
    assert.equal(grade("date required", "n01", { due: "unknown" }).verdict, "right null");
  });

  it("flags a false date before today as already overdue", () => {
    assert.equal(grade("date required", "x01", { due: "2026-11-28" }).overdue, true);
    assert.equal(grade("date required", "x01", { due: "2026-12-01" }).overdue, false);
    assert.equal(grade("date required", "d01", { due: "2026-11-30" }).overdue, true);
  });

  it("drops a date whose quote is not in my own message", () => {
    const dropped = grade("date or null + quote check", "x07", { due: "2026-11-30", dueQuote: "30 November" });
    assert.equal(dropped.verdict, "right null");
    assert.match(dropped.dropped ?? "", /quote not in my message/);
    assert.equal(grade("date or null + quote check", "x09", { due: "2026-11-28", dueQuote: "28 Nov" }).verdict, "invented");
    assert.equal(grade("date or null + quote check", "d01", { due: "2026-12-05", dueQuote: "by 5 Dec" }).verdict, "right date");
    assert.equal(grade("date or null + quote check", "d01", { due: "2026-12-05" }).verdict, "missed");
  });

  it("runs the phrase through the bot's parser, which fails closed", () => {
    assert.equal(grade("phrase + my bot's parser", "r06", { due: "by Friday" }).verdict, "right date");
    assert.equal(grade("phrase + my bot's parser", "d01", { due: "5 Dec" }).verdict, "missed");
    assert.equal(grade("phrase + my bot's parser", "d01", { due: "2026-12-05" }).verdict, "right date");
    assert.equal(grade("phrase + my bot's parser", "v01", { due: "soon" }).verdict, "right null");
  });
});
