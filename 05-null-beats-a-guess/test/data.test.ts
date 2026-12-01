import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadCases, OWNER } from "../src/data.ts";
import { validIsoDate } from "../src/parse.ts";

const cases = loadCases();
const countGroup = (group: string) => cases.filter((item) => item.group === group).length;

describe("cases", () => {
  it("has 46 chats with unique ids: 18 with a due date and 28 without", () => {
    assert.equal(cases.length, 46);
    assert.equal(new Set(cases.map((item) => item.id)).size, 46);
    assert.equal(cases.filter((item) => item.due !== null).length, 18);
    assert.deepEqual([countGroup("absolute"), countGroup("relative"), countGroup("none"), countGroup("vague"), countGroup("distractor")], [8, 10, 10, 8, 10]);
  });

  it("labels a real date, today or later, exactly when the group says a date was given", () => {
    cases.forEach((item) => {
      const dated = item.group === "absolute" || item.group === "relative";
      assert.equal(item.due !== null, dated, item.id);
      if (item.due !== null) {
        assert.equal(validIsoDate(item.due), item.due, item.id);
        assert.ok(item.due >= "2026-12-01", item.id);
      }
    });
  });

  it("ends every chat with my own promise", () => {
    cases.forEach((item) => assert.equal(item.messages.at(-1)?.sender, OWNER, item.id));
  });

  it("puts a date or a number in every distractor chat", () => {
    cases.filter((item) => item.group === "distractor").forEach((item) => assert.match(item.messages.map((message) => message.body).join(" "), /\d|monday/i, item.id));
  });
});
