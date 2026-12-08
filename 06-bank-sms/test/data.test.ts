import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadCases } from "../src/data.ts";
import { amountsIn, reference } from "../src/normalise.ts";

const cases = loadCases();
const transactions = cases.filter((item) => item.label.type !== null);

describe("cases", () => {
  it("has 58 SMS with unique ids: 46 transactions and 12 that are not", () => {
    assert.equal(cases.length, 58);
    assert.equal(new Set(cases.map((item) => item.id)).size, 58);
    assert.equal(transactions.length, 46);
  });

  it("labels a non transaction with nothing but a null type", () => {
    cases
      .filter((item) => item.group === "not a transaction")
      .forEach((item) => assert.deepEqual(Object.values(item.label), [null, null, null, null, null, null], item.id));
  });

  it("only labels values that appear in the SMS", () => {
    transactions.forEach((item) => {
      const { label, sms } = item;
      const amounts = amountsIn(sms);
      assert.ok(label.amount && amounts.has(label.amount), `${item.id} amount`);
      if (label.balance) assert.ok(amounts.has(label.balance), `${item.id} balance`);
      if (label.account) assert.ok(sms.includes(label.account), `${item.id} account`);
      if (label.reference) assert.ok((reference(sms) ?? "").includes(label.reference), `${item.id} reference`);
      if (label.counterparty) assert.ok(label.counterparty.some((name) => name !== null && sms.toLowerCase().includes(name)), `${item.id} counterparty`);
    });
  });

  it("writes amounts with two decimals and counterparties in lower case", () => {
    transactions.forEach((item) => {
      assert.match(item.label.amount ?? "", /^\d+\.\d{2}$/, item.id);
      item.label.counterparty?.forEach((name) => assert.equal(name, name?.toLowerCase() ?? null, item.id));
      if (item.label.balance) assert.match(item.label.balance, /^\d+\.\d{2}$/, item.id);
    });
  });
});
