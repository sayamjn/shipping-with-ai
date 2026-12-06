import type { JsonSchema } from "./types.ts";

const DUE_DESCRIPTION = "the due date as YYYY-MM-DD";

const commitmentSchema = (dueType: string | ReadonlyArray<string>): JsonSchema => ({
  name: "commitment",
  schema: {
    type: "object",
    properties: {
      text: { type: "string", description: "a short description of what I will do, max 12 words" },
      due: { type: dueType, description: DUE_DESCRIPTION },
    },
    required: ["text", "due"],
    additionalProperties: false,
  },
});

export const STRING_DUE = commitmentSchema("string");
export const STRING_OR_NULL_DUE = commitmentSchema(["string", "null"]);
