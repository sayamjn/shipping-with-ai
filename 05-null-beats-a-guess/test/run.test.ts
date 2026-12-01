import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runEval } from "../src/evaluate.ts";
import { setupRows } from "../src/report.ts";
import { scriptedModel } from "../src/scripted.ts";
import type { Model } from "../src/types.ts";

describe("offline run", () => {
  it("is labelled as a stand-in; answering today everywhere is right three times and invents the rest", async () => {
    const run = await runEval(scriptedModel());
    assert.match(run.model, /not a real model/);
    const rows = setupRows(run).map((row) => [row.setup, row["right dates"], row["wrong dates"], row["missed dates"], row["invented dates"], row["dropped by code"]]);
    assert.deepEqual(rows, [
      ["date required", "3/18", 15, 0, 28, 0],
      ["date or null", "3/18", 15, 0, 28, 0],
      ["date or null + quote check", "1/18", 0, 17, 0, 45],
      ["phrase + my bot's parser", "3/18", 15, 0, 28, 0],
    ]);
  });

  it("records a failed model call as an error instead of stopping the run", async () => {
    const failing: Model = { name: "down", generate: async () => Promise.reject(new Error("503")) };
    const run = await runEval(failing);
    assert.deepEqual(setupRows(run).map((row) => row.errors), [46, 46, 46, 46]);
  });
});
