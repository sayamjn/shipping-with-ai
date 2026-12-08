import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { withChecks, needsFallback } from "../src/checks.ts";
import { loadCases } from "../src/data.ts";
import { gradeAnswer } from "../src/grade.ts";
import { parseReply } from "../src/reply.ts";
import type { Answer, Extraction } from "../src/types.ts";

const byId = (id: string) => loadCases().find((item) => item.id === id)!;
const none: Extraction = { type: null, amount: null, account: null, balance: null, counterparty: null, reference: null };
const answer = (id: string, extraction: Partial<Extraction> | null): Answer => ({ id, extraction: extraction ? { ...none, ...extraction } : null });
const verdict = (id: string, extraction: Partial<Extraction> | null) => gradeAnswer(byId(id), answer(id, extraction)).verdict;

describe("grading", () => {
  it("sorts every money answer into one verdict", () => {
    assert.equal(verdict("u01", { type: "debit", amount: "250.00" }), "right");
    assert.equal(verdict("u01", { type: "credit", amount: "250.00" }), "wrong type");
    assert.equal(verdict("u01", { type: "debit", amount: "25.00" }), "wrong amount");
    assert.equal(verdict("u01", { type: "debit" }), "missed");
    assert.equal(verdict("u01", {}), "missed");
    assert.equal(verdict("n01", {}), "right null");
    assert.equal(verdict("n01", { type: "debit", amount: "1299.00" }), "phantom");
    assert.equal(verdict("u01", null), "failed call");
    assert.equal(gradeAnswer(byId("u01"), { id: "u01", extraction: null, reply: "oops", error: "reply is not JSON" }).verdict, "bad reply");
  });

  it("scores the other fields only on transactions", () => {
    const grade = gradeAnswer(byId("u08"), answer("u08", { type: "debit", amount: "1200.00", account: "2290", balance: "23456.70", counterparty: "rentpay.flat9@ybl", reference: "634212345608" }));
    assert.deepEqual(grade.fields, { account: true, balance: true, counterparty: true, reference: true });
    assert.equal(gradeAnswer(byId("n01"), answer("n01", {})).fields, null);
  });

  it("accepts any listed spelling of the counterparty", () => {
    const grade = gradeAnswer(byId("k01"), answer("k01", { type: "debit", amount: "1299.00", counterparty: "amazon" }));
    assert.equal(grade.fields?.counterparty, true);
  });
});

describe("replies", () => {
  it("treats a reply that is not JSON, or an unknown type, as an error, never as null", () => {
    assert.equal(parseReply("not json").ok, false);
    assert.equal(parseReply(undefined).ok, false);
    assert.equal(parseReply(JSON.stringify({ ...none, type: "refund" })).ok, false);
    assert.deepEqual(parseReply(JSON.stringify({ ...none, type: "debit", amount: "Rs.1,299" })), { ok: true, extraction: { ...none, type: "debit", amount: "1299.00" } });
  });
});

describe("checks in code", () => {
  it("drops an amount, account, balance or reference that is not in the SMS, and keeps the rest", () => {
    const item = byId("u08");
    const checked = withChecks(item, answer("u08", { type: "debit", amount: "1300.00", account: "9999", balance: "23456.70", counterparty: "someone", reference: "634212345608" }));
    assert.deepEqual(checked.extraction, { type: "debit", amount: null, account: null, balance: "23456.70", counterparty: "someone", reference: "634212345608" });
  });

  it("falls back to the LLM only when the parser has no type or no amount", () => {
    assert.equal(needsFallback(answer("u01", { type: "debit", amount: "250.00" })), false);
    assert.equal(needsFallback(answer("u01", { type: "debit" })), true);
    assert.equal(needsFallback(answer("n01", {})), true);
  });
});

describe("lining up", () => {
  it("refuses to grade an answer against a different case", () => {
    assert.throws(() => gradeAnswer(byId("u01"), answer("u02", {})), /graded against case u01/);
  });

  it("accepts null as a counterparty where the label lists it", () => {
    const grade = gradeAnswer(byId("t05"), answer("t05", { type: "debit", amount: "1499.00" }));
    assert.equal(grade.fields?.counterparty, true);
  });
});
