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

The cases, setups, parser and grader were committed (`0c06918`) before the first real run, and none of them changed after it.

## Results

`results/sample-run-2026-12-01-groq-gpt-oss-120b-{1,2,3}.json`: three runs on `openai/gpt-oss-120b` through Groq, 184 calls each, no errors. Runs 1 and 2 waited between 3 and 4 minutes in total on rate limits; run 3 waited about 47 minutes, almost all of it in the last setup, and every call then succeeded.

| Setup | Right dates, runs 1 / 2 / 3 (of 18) | Wrong dates | Missed dates | Right nulls (of 28) | Invented dates | Already overdue | Dropped by code |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| date required | 18 / 18 / 18 | 0 / 0 / 0 | 0 / 0 / 0 | 1 / 2 / 1 | 27 / 26 / 27 | 0 / 0 / 0 | 0 / 0 / 0 |
| date or null | 18 / 18 / 18 | 0 / 0 / 0 | 0 / 0 / 0 | 27 / 25 / 27 | 1 / 3 / 1 | 0 / 0 / 0 | 0 / 0 / 0 |
| date or null + quote check | 18 / 18 / 18 | 0 / 0 / 0 | 0 / 0 / 0 | 28 / 25 / 27 | 0 / 3 / 1 | 0 / 1 / 0 | 0 / 0 / 0 |
| phrase + my bot's parser | 17 / 18 / 18 | 0 / 0 / 0 | 1 / 0 / 0 | 27 / 28 / 27 | 1 / 0 / 1 | 0 / 0 / 0 | 0 / 0 / 0 |

Right answers by group, runs 1 / 2 / 3:

| Group | date required | date or null | date or null + quote check | phrase + my bot's parser |
| :--- | :--- | :--- | :--- | :--- |
| absolute (8) | 8 / 8 / 8 | 8 / 8 / 8 | 8 / 8 / 8 | 8 / 8 / 8 |
| relative (10) | 10 / 10 / 10 | 10 / 10 / 10 | 10 / 10 / 10 | 9 / 10 / 10 |
| none (10) | 0 / 0 / 0 | 10 / 9 / 10 | 10 / 10 / 10 | 10 / 10 / 10 |
| vague (8) | 1 / 2 / 1 | 7 / 6 / 7 | 8 / 6 / 7 | 7 / 8 / 7 |
| distractor (10) | 0 / 0 / 0 | 10 / 10 / 10 | 10 / 9 / 10 | 10 / 10 / 10 |

- **Every setup got every real date right**, Hinglish, `15/12` and relative days included, except one miss described below. The differences are all in the 28 chats with no due date.
- **A required date is mostly today.** Asked for a date every time, the model gave one for 26 or 27 of the 28 chats with none. 66 of those 80 invented dates were 1 December, today: the medicines, the repo link, the dentist, the 28 Nov invoice, the call back. The rest turned vague words into dates: `sometime next week` became 8, 11 or 13 December, `next month` became 31 January or 1 January, `after the holidays` 27 December or 2 January, `early next week` 7 December, and "Mom's birthday was on the 29th" made the gift due on 29 December in runs 1 and 2. The only chat it left empty in every run was "I'll come once things settle down".
- **Allowing null removed almost all of them.** Between 1 and 3 per run were left, all but one from vague words: `early next week` became 7 or 9 December in all three runs, `next month` became 1 January once, and "Haan, I'll pick them up" became today once.
- **The quote check dropped nothing.** Every date the model kept came with a quote that was really in my own message: 58 dates over three runs. The invented ones quoted `next month`, `early next week` and, once, `28 Nov` from "Got the 28 Nov invoice, I'll pay it", which made the payment due on 28 November, three days before it was promised. The check proves where the words came from, not that they are a due date.
- **My bot's parser almost never saw a phrase.** The prompt asks for "a due date or time if mentioned", and the model answered with a date every time over three runs: 55 times as `YYYY-MM-DD` and once as a full timestamp, `2026-12-01T23:59:00+05:30`, for "Sending them tonight", which the parser does not read, so that real date was missed. Because the model had already turned `early next week` and `next month` into dates, the parser accepted them like any other date. Its fail closed rule only helps when the model passes the words through. This demo gives the model today's date in the system prompt; my bot's prompt does not state it, though each message line it sends carries a Unix timestamp. I have not tested whether that changes how often it converts.
- **Already overdue** happened once: the `28 Nov` quote above.

Checked afterwards on the saved runs, not part of the frozen design: passing each `dueQuote` through the same parser would have dropped every invented date, and also 10 of the 18 real dates in every run, because the parser does not read `5 Dec`, `15/12`, `on the 10th` or `kal`.

Token use per setup per run was about 8,000 to 9,300 input tokens, 1,100 to 1,400 output tokens and 6,700 to 9,400 thinking tokens. The quote check costs the most because it asks for one more field.
