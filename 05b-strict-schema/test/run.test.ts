import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { runEval } from "../src/evaluate.ts";
import { setupRows } from "../src/report.ts";
import { scriptedModel } from "../src/scripted.ts";
import type { Model } from "../src/types.ts";

const SOURCE = new URL("../../05-null-beats-a-guess/data/cases.jsonl", import.meta.url);
const SETUP_NAMES = ["strict string", "strict string or null", "strict string or null + prompt allows null"];

describe("offline run", () => {
  it("is labelled as a stand-in; answering today everywhere is right three times and invents the rest", async () => {
    const run = await runEval(scriptedModel());
    assert.match(run.model, /not a real model/);
    const rows = setupRows(run).map((row) => [row.setup, row["right dates"], row["wrong dates"], row["missed dates"], row["invented dates"]]);
    assert.deepEqual(rows, SETUP_NAMES.map((name) => [name, "3/18", 15, 0, 28]));
  });

  it("records a failed model call as an error instead of stopping the run", async () => {
    const failing: Model = { name: "down", generate: async () => Promise.reject(new Error("503")) };
    const run = await runEval(failing);
    assert.deepEqual(setupRows(run).map((row) => row.errors), [46, 46, 46]);
  });

  it("makes 138 calls in a real run: 46 chats in each of 3 setups", async () => {
    let calls = 0;
    await runEval({
      name: "count",
      generate: async () => {
        calls += 1;
        return { text: "{}", usage: { inputTokens: 0, outputTokens: 0 } };
      },
    });
    assert.equal(calls, 138);
  });
});

describe("cases", () => {
  it("are byte for byte the cases of 05-null-beats-a-guess when that folder is next to this one", { skip: !existsSync(SOURCE) }, () => {
    assert.equal(readFileSync(new URL("../data/cases.jsonl", import.meta.url), "utf8"), readFileSync(SOURCE, "utf8"));
  });
});
