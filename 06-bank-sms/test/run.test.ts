import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadCases } from "../src/data.ts";
import { runEval, setupsOf } from "../src/evaluate.ts";
import { parserAnswer } from "../src/parser.ts";
import { SCHEMA } from "../src/prompt.ts";
import { scriptedModel } from "../src/scripted.ts";
import type { Model } from "../src/types.ts";

describe("offline run", () => {
  it("derives seven setups from the parser and two models, each with 58 answers", async () => {
    const run = await runEval([scriptedModel("big"), scriptedModel("small")]);
    const setups = setupsOf(run);
    assert.equal(setups.length, 7);
    setups.forEach((setup) => assert.equal(setup.answers.length, 58, setup.name));
    assert.match(run.models[0].model, /not a real model/);
  });

  it("builds the fallback setup from the parser's answer, or the checked model answer when the parser has no type or amount", async () => {
    const run = await runEval([scriptedModel("big")]);
    const [parser, , checked, fallback] = setupsOf(run);
    fallback.answers.forEach((answer, idx) => {
      const parsed = parser.answers[idx].extraction;
      const expected = parsed?.type && parsed.amount ? parser.answers[idx] : checked.answers[idx];
      assert.deepEqual(answer, expected, answer.id);
    });
    assert.equal(fallback.fallbacks, parser.answers.filter((answer) => !answer.extraction?.type || !answer.extraction.amount).length);
  });

  it("makes 116 calls in a real run: 58 SMS for each of 2 models", async () => {
    let calls = 0;
    const counting: Model = { name: "count", generate: async () => ((calls += 1), { text: "{}", usage: { inputTokens: 0, outputTokens: 0 } }) };
    await runEval([counting, counting]);
    assert.equal(calls, 116);
  });

  it("records a failed call as an error instead of stopping the run", async () => {
    const failing: Model = { name: "down", generate: async () => Promise.reject(new Error("503")) };
    const run = await runEval([failing]);
    assert.equal(run.models[0].answers.filter((answer) => answer.error === "503").length, 58);
  });
});

describe("the parser and the schema", () => {
  it("runs the pinned parser on every SMS without throwing", () => {
    loadCases().forEach((item) => assert.equal(parserAnswer(item).error, undefined, item.id));
  });

  it("gets the README example's amount right (the README's printed output shows the balance)", () => {
    const sms = "INR 2000 debited from A/c no. XX3423 on 05-02-19 07:27:11 IST at ECS PAY. Avl Bal- INR 2343.23.";
    const item = { id: "readme", group: "transfer" as const, bank: "", sms, label: { type: null, amount: null, account: null, balance: null, counterparty: null, reference: null } };
    assert.equal(parserAnswer(item).extraction?.amount, "2000.00");
  });

  it("follows Groq's strict mode rules: every property required, no extra properties, null as a union", () => {
    const schema = SCHEMA.schema as { properties: Record<string, { type: unknown }>; required: string[]; additionalProperties: boolean };
    assert.deepEqual(Object.keys(schema.properties).sort(), [...schema.required].sort());
    assert.equal(schema.additionalProperties, false);
    Object.values(schema.properties).forEach((property) => assert.deepEqual(property.type, ["string", "null"]));
    assert.deepEqual((schema.properties.type as { enum?: unknown }).enum, ["debit", "credit", null]);
  });
});
