import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { groqModel } from "../src/groq.ts";
import { SETUPS } from "../src/setups.ts";
import { TASKS } from "../src/prompts.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const sentBody = async (schema: (typeof SETUPS)[number]["schema"] | undefined) => {
  let body: any;
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    body = JSON.parse(String(init.body));
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"text":"x","due":null}' } }], usage: {} }), { status: 200 });
  }) as typeof fetch;
  await groqModel("test-key").generate({ system: "s", turns: [{ role: "user", text: "u" }], schema });
  return body;
};

describe("setups follow Groq's strict mode rules", () => {
  it("has three setups on the same model, each with a closed schema that lists every property as required", () => {
    assert.deepEqual(SETUPS.map((setup) => setup.name), ["strict string", "strict string or null", "strict string or null + prompt allows null"]);
    SETUPS.forEach((setup) => {
      const { properties, required, additionalProperties } = setup.schema.schema as any;
      assert.deepEqual(required, Object.keys(properties));
      assert.equal(additionalProperties, false);
    });
  });

  it("changes only the type of due, and for setup 3 only the prompt", () => {
    const dueTypes = SETUPS.map((setup) => (setup.schema.schema as any).properties.due.type);
    assert.deepEqual(dueTypes, ["string", ["string", "null"], ["string", "null"]]);
    assert.deepEqual(SETUPS.map((setup) => setup.task), ["required", "required", "nullable"]);
    assert.doesNotMatch(TASKS.required, /null/);
    assert.match(TASKS.nullable, /or null if I did not give a due date/);
  });

  it("sends response_format json_schema with strict true", async () => {
    const body = await sentBody(SETUPS[1].schema);
    assert.equal(body.model, "openai/gpt-oss-120b");
    assert.equal(body.response_format.type, "json_schema");
    assert.equal(body.response_format.json_schema.strict, true);
    assert.deepEqual(body.response_format.json_schema.schema, SETUPS[1].schema.schema);
  });

  it("sends no response_format when a request has no schema", async () => {
    assert.equal((await sentBody(undefined)).response_format, undefined);
  });
});
