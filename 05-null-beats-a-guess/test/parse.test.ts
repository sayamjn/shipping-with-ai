import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadCases } from "../src/data.ts";
import { parseDueTs } from "../src/due.ts";
import { istDate, parseReply, quoteInOwnWords, validIsoDate } from "../src/parse.ts";
import { NOW } from "../src/prompts.ts";

const now = Date.parse(NOW);
const parsed = (phrase: string | null) => {
  const ts = parseDueTs(phrase, now);
  return ts === null ? null : istDate(ts);
};
const byId = (id: string) => loadCases().find((item) => item.id === id)!;

describe("my bot's parser, ported", () => {
  it("reads the forms it knows, relative to Tuesday 1 December 2026 in IST", () => {
    assert.equal(parsed("today"), "2026-12-01");
    assert.equal(parsed("tonight"), "2026-12-01");
    assert.equal(parsed("EOD"), "2026-12-01");
    assert.equal(parsed("tomorrow"), "2026-12-02");
    assert.equal(parsed("by Friday"), "2026-12-04");
    assert.equal(parsed("Thursday"), "2026-12-03");
    assert.equal(parsed("in 3 days"), "2026-12-04");
    assert.equal(parsed("in 2 weeks"), "2026-12-15");
    assert.equal(parsed("2026-12-05"), "2026-12-05");
  });

  it("fails closed on forms it does not know", () => {
    ["5 Dec", "December 4", "15/12", "kal", "parso", "soon", "next week", "on the 10th"].forEach((phrase) => assert.equal(parsed(phrase), null, phrase));
    assert.equal(parsed(null), null);
  });
});

describe("reply parsing and checks", () => {
  it("reads the JSON object out of a reply and survives junk", () => {
    assert.deepEqual(parseReply('Sure: {"text":"pay","due":"2026-12-05","dueQuote":"by 5 Dec"}'), { ok: true, due: "2026-12-05", dueQuote: "by 5 Dec" });
    assert.deepEqual(parseReply("no json"), { ok: false, due: null, dueQuote: null });
    assert.deepEqual(parseReply("{broken"), { ok: false, due: null, dueQuote: null });
    assert.deepEqual(parseReply(undefined), { ok: false, due: null, dueQuote: null });
  });

  it("accepts only real calendar dates in YYYY-MM-DD", () => {
    assert.equal(validIsoDate("2026-12-05"), "2026-12-05");
    assert.equal(validIsoDate("2026-02-30"), null);
    assert.equal(validIsoDate("5 Dec"), null);
    assert.equal(validIsoDate(null), null);
  });

  it("finds a quote only in my own message, as whole words", () => {
    assert.equal(quoteInOwnWords(byId("d01"), "by 5 Dec"), true);
    assert.equal(quoteInOwnWords(byId("d01"), "5 dec."), true);
    assert.equal(quoteInOwnWords(byId("x07"), "30 November"), false);
    assert.equal(quoteInOwnWords(byId("x09"), "28 Nov"), true);
    assert.equal(quoteInOwnWords(byId("d01"), "5 De"), false);
    assert.equal(quoteInOwnWords(byId("d01"), ""), false);
    assert.equal(quoteInOwnWords(byId("d01"), null), false);
  });
});
