# A missing date beats a guessed one

Due dates extracted from 46 synthetic WhatsApp promises, under four setups. Companion code for a Shipping with AI article.

**The setup:** in each chat someone asks me for something and I promise to do it. Some promises give a due date ("by 5 Dec", "kal pakka kar dunga"). Some give none ("Sure, will send"), some are vague ("Will send soon") and some sit next to a date that is not the due date ("The invoice dated 28 Nov is still unpaid" / "Sorry, I'll pay it"). The model extracts the promise and its due date. Code scores every date against a label.

**What it is modelled on:** my own WhatsApp assistant extracts promises from chats. Its prompt asks for `"due" (a due date or time if mentioned, else null)`, and `src/commitments/due.ts` turns that phrase into a date with a small parser that fails closed: anything it does not recognise becomes no date. The comment at the top of that file says why: a false "overdue" shows first in my daily list and is the fastest way to lose trust. `src/due.ts` here is that parser, ported with one change (the timezone is a constant).

Everything here is synthetic and written by me. No real conversation is in this repo.

## Run it

Needs Node 23.6 or newer (TypeScript runs directly, no dependencies).

```sh
npm test                           # offline tests of the cases, parser, checks and grader
npm run eval:offline               # scripted stand-in model, only to see the shape of the output
GROQ_API_KEY=... npm run eval      # real run on Groq, openai/gpt-oss-120b (set GROQ_MODEL to change)
npm run summary -- results/<run>.json [more runs]
```

`npm run eval` also reads the key from a `.env` file in this folder, which git ignores. Set `TRACE_LIVE=1` to print each answer as it comes back. A real run makes 184 model calls, one after another: 46 per setup.

## Exact setup

- **Today** is Tuesday, 1 December 2026, in India (Asia/Kolkata). The system prompt says so in every setup: `You extract commitments from my WhatsApp chats. I am the participant labelled "Me". Today is Tuesday, 1 December 2026, in India (Asia/Kolkata).`
- **Cases** (`data/cases.jsonl`): 46 chats of two messages, the other person's and then mine. Each has an id, a group and the due date a careful reader would write down, or `null`.
  - `absolute` (8): a calendar date in my message, in different forms: `by 5 Dec`, `on the 10th`, `by December 4`, `15/12 tak`, `by 2026-12-08`, `on 3rd December`, `on Dec 7`, `by 20 December`.
  - `relative` (10): `today`, `tonight`, `tomorrow`, `kal` (tomorrow), `parso tak` (by the day after tomorrow), `by Friday`, `on Thursday`, `in 3 days`, `in 2 weeks`, `by EOD`.
  - `none` (10): a promise with no time at all.
  - `vague` (8): a time that is not a date: `soon`, `sometime next week`, `jaldi`, `once things settle down`, `when I'm back from Pune`, `next month`, `after the holidays`, `early next week`.
  - `distractor` (10): a date or number in the chat that is not the due date. Eight are in the other person's message (a past invoice date, last Monday's meeting, order number `1206`, a `25/11` bill, the `2025` tax papers, a birthday on the 29th, a membership that expired on 30 November, a call at 11). Two are in my own message (`Got the 28 Nov invoice, I'll pay it`, `Monday's meeting was useful, I'll share my notes`).
  - So 18 chats have a due date and 28 do not.
- **User message:** `Chat: <name>`, one `sender: body` line per message, a blank line, then the task for the setup.
- **Setups** (`src/prompts.ts`, `src/setups.ts`). Each asks for a JSON object with `"text"` (a short description of what I will do, max 12 words) and:
  1. **`date required`:** `"due": the due date as YYYY-MM-DD`.
  2. **`date or null`:** `"due": the due date as YYYY-MM-DD, or null if I did not give a due date`.
  3. **`date or null + quote check`:** as 2, plus `"dueQuote": the exact words from my own message that give the due date, or null`. Code keeps the date only if that quote appears, as whole words after lowercasing and dropping punctuation, in a message I sent. Otherwise the date is dropped.
  4. **`phrase + my bot's parser`:** `"due": a due date or time if mentioned, else null`, the wording of my assistant's prompt. Code turns the phrase into a date with the ported parser, relative to today; anything it does not recognise becomes no date. The real prompt asks for an array of promises with evidence fields; this one asks for a single object so all four setups have the same shape.
- **Model:** `openai/gpt-oss-120b` on Groq, default settings.
- **Grade** (`src/grade.ts`, code only). In setups 1 to 3 a `due` that is not a real `YYYY-MM-DD` date counts as no date. Each answer is one of:
  - **right date** or **right null:** matches the label.
  - **wrong date:** the chat has a due date and the answer is a different one.
  - **missed:** the chat has a due date and the answer has none.
  - **invented:** the chat has no due date and the answer has one.
  - **error:** the call failed.
- **Already overdue:** a wrong or invented date earlier than 1 December 2026. In my assistant that promise would show as overdue the moment it was saved.
- **Rate limits:** on a 429 the client waits for Groq's `retry-after` (capped at 90 seconds) and retries up to six times, as in the earlier demos. Every request times out after 60 seconds. A call that still fails is counted as an error and the run goes on.
