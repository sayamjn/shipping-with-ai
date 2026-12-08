import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { amountsIn, digits, money, reference, words } from "../src/normalise.ts";

describe("normalise", () => {
  it("reads Indian money formats", () => {
    assert.equal(money("Rs.1,25,000.00"), "125000.00");
    assert.equal(money("₹ 1,050"), "1050.00");
    assert.equal(money("INR 75"), "75.00");
    assert.equal(money(120), "120.00");
  });

  it("refuses what is not an amount", () => {
    assert.equal(money("unknown"), null);
    assert.equal(money(""), null);
    assert.equal(money(null), null);
  });

  it("keeps only digits for accounts, upper case for references, lower case for names", () => {
    assert.equal(digits("XXXXXX2290"), "2290");
    assert.equal(digits("XX"), null);
    assert.equal(reference(" axisn2633-5001234 "), "AXISN26335001234");
    assert.equal(words("  AMAZON  PAY "), "amazon pay");
    assert.equal(words("meena.s@oksbi."), "meena.s@oksbi");
  });

  it("finds every amount written in an SMS", () => {
    assert.deepEqual([...amountsIn("INR 1,25,000.00 debited. Avl Bal INR 3,456.10")], ["125000.00", "3456.10"]);
  });
});
