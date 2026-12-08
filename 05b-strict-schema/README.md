# Does strict mode stop a guessed date?

The same 46 synthetic WhatsApp promises as [`05-null-beats-a-guess`](../05-null-beats-a-guess), answered under Groq's JSON schema strict mode instead of prompt wording alone. Follow up to "A missing date beats a guessed one". Companion code for a Shipping with AI article.

**The question:** in demo 05, a prompt that required a date got an invented one for 80 of 84 chances (the 28 chats with no due date, three runs), and a prompt that allowed null got one for 5 of 84. Groq's strict mode forces the reply to match a schema, and says every property must be in `required`. So "no value" has to be written as a type that allows null. Does the schema change what the model does when there is no date?

Everything here is synthetic. No real conversation is in this repo.

## What the Groq docs say, and what it limits

Read on 6 December 2026 at https://console.groq.com/docs/structured-outputs.

- The request is `response_format: { type: "json_schema", json_schema: { name, strict: true, schema } }`. `strict` defaults to false.
- `openai/gpt-oss-120b` is listed for strict mode, so this test can run on the same model as demo 05.
- In strict mode every property must be in `required` and every object must set `additionalProperties: false`. Optional fields are not supported. A nullable field is written as a union such as `"type": ["string", "null"]` and still listed in `required`.
- The page lists `type`, `properties`, `required`, `additionalProperties`, `items`, `enum`, `description`, `minimum`, `maximum`, `anyOf` and `$defs` as used or supported. It does not list `pattern` or `format`, so the schema does not use them. `YYYY-MM-DD` stays in the property description and the prompt, and the grader checks the shape, as in demo 05.
- Strict mode guarantees the shape of the reply, not that the content is right.
- Streaming and tool use are not supported with structured outputs; this demo uses neither.

## Run it

Needs Node 23.6 or newer (TypeScript runs directly, no dependencies).

```sh
npm test                           # offline tests of the cases, schemas, request shape and grader
npm run eval:offline               # scripted stand-in model, only to see the shape of the output
GROQ_API_KEY=... npm run eval      # real run on Groq, openai/gpt-oss-120b (set GROQ_MODEL to change)
npm run summary -- results/<run>.json [more runs]
```

`npm run eval` also reads the key from a `.env` file in this folder, which git ignores. Set `TRACE_LIVE=1` to print each answer as it comes back. A real run makes 138 model calls, one after another: 46 per setup, 3 setups. It prints that count before it starts.

## Exact setup

- **Cases:** `data/cases.jsonl` is a copy of demo 05's file, byte for byte, with the same hand labels. A test checks that when the two folders sit side by side. The groups are the same: 8 absolute, 10 relative, 10 none, 8 vague, 10 distractor; 18 chats have a due date and 28 do not.
- **System prompt, today and user message:** the same as demo 05 (today is Tuesday, 1 December 2026, in India).
- **Model:** `openai/gpt-oss-120b` on Groq, default settings, `strict: true` in every setup.
- **Schema** (`src/schemas.ts`): an object with `text` (string) and `due`, both required, no other properties allowed. The description of `due` is `the due date as YYYY-MM-DD`.
- **Setups** (`src/setups.ts`):
  1. **`strict string`:** `due` is `"type": "string"`. The prompt is demo 05's required wording: `"due": the due date as YYYY-MM-DD`. The model cannot answer null.
  2. **`strict string or null`:** `due` is `"type": ["string", "null"]`. The prompt is the same required wording as setup 1, so only the schema allows null.
  3. **`strict string or null + prompt allows null`:** the same schema as 2, and demo 05's prompt wording `or null if I did not give a due date`. Both the schema and the prompt allow null.
- **Grade:** the demo 05 grader (`src/grade.ts`, copied unchanged apart from the fields for setups this demo does not have). A `due` that is not a real `YYYY-MM-DD` date counts as no date. Each answer is a right date, right null, wrong date, missed, invented or error. A wrong or invented date before 1 December 2026 also counts as already overdue. In setup 1 the model can only write a string, so a string such as `unknown` counts as no date, as in demo 05.
- **Rate limits:** the same client as demo 05. On a 429 it waits for Groq's `retry-after` (capped at 90 seconds) and retries up to six times. Every request times out after 60 seconds. Calls are sequential. A call that still fails, including a 400 from Groq rejecting the schema, is counted as an error and the run goes on.
- **Not carried over:** demo 05's quote check and bot parser setups, since they test other things.

## Limitations

- One model, one date, 46 chats written by me, so counts are small and the real run should be repeated before any claim.
- Strict mode here is constrained decoding on the output. This test says nothing about how the model reasons before it answers.
- The schema keeps the `YYYY-MM-DD` shape only through its description, because the docs do not list `pattern`.
- Setup 2 changes only the schema from setup 1, and setup 3 changes only the prompt from setup 2, so each step isolates one change. The model may still read the schema as part of its instructions.
- The offline stand in always answers today. It shows the output shape and exercises the grader, nothing about any model.

## Results

`results/sample-run-2026-12-07-groq-gpt-oss-120b-1.json`, `results/sample-run-2026-12-08-groq-gpt-oss-120b-2.json` and `results/sample-run-2026-12-08-groq-gpt-oss-120b-3.json`: three runs on `openai/gpt-oss-120b` through Groq, run 1 on 7 December and runs 2 and 3 on 8 December, 138 calls each, no errors. Each run waited between 5 and 6 minutes in total on rate limits. Two earlier attempts on 7 December stalled on Groq's daily token limit and saved nothing.

| Setup | Right dates, runs 1 / 2 / 3 (of 18) | Wrong dates | Missed dates | Right nulls (of 28) | Invented dates | Already overdue | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| strict string | 18 / 18 / 18 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 28 / 28 / 28 | 1 / 1 / 1 | 0 / 0 / 0 |
| strict string or null | 18 / 18 / 18 | 0 / 0 / 0 | 0 / 0 / 0 | 22 / 22 / 22 | 6 / 6 / 6 | 1 / 1 / 1 | 0 / 0 / 0 |
| strict string or null + prompt allows null | 18 / 18 / 18 | 0 / 0 / 0 | 0 / 0 / 0 | 26 / 26 / 25 | 2 / 2 / 3 | 0 / 0 / 0 | 0 / 0 / 0 |

Right answers by group, runs 1 / 2 / 3:

| Group | strict string | strict string or null | strict string or null + prompt allows null |
| :--- | :--- | :--- | :--- |
| absolute (8) | 8 / 8 / 8 | 8 / 8 / 8 | 8 / 8 / 8 |
| relative (10) | 10 / 10 / 10 | 10 / 10 / 10 | 10 / 10 / 10 |
| none (10) | 0 / 0 / 0 | 10 / 10 / 10 | 10 / 10 / 10 |
| vague (8) | 0 / 0 / 0 | 5 / 5 / 5 | 6 / 6 / 5 |
| distractor (10) | 0 / 0 / 0 | 7 / 7 / 7 | 10 / 10 / 10 |

- **Every setup got every real date right in every run.** The differences are all in the 28 chats with no due date.
- **A strict string is a date every time.** With `due` typed as a string, the model gave a date for all 28 chats with none, in all three runs: 84 of 84, against 80 of 84 for demo 05's prompt that required a date. 22, 21 and 22 of the 28 were 1 December, the date in the prompt. `next month` became 1 January in every run, and "Got the 28 Nov invoice, I'll pay it" became 28 November, already overdue.
- **The nullable schema alone left the same six every run:** `sometime next week`, `next month`, `early next week`, the gift after "Mom's birthday was on the 29th", the gym renewal after "Your membership expired on 30 November", and the 28 Nov invoice.
- **Adding the null clause to the prompt fixed all three distractors in every run.** Left: `early next week` as 7 December in all three runs, `next month` as 1 January in runs 1 and 3, and `sometime next week` as 7 December in runs 2 and 3. 7 of 84 in total, against 5 of 84 for demo 05's prompt that allowed null without strict mode, on a different day.
- **Strict mode guaranteed the shape:** no reply failed to parse and no call errored. It did not stop invented values; whether the model may answer null still depends on the schema's types and the prompt's words.
