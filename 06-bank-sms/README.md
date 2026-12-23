# Bank SMS: rules, an LLM, or both?

An expense tracker reads the SMS your bank sends: "Rs.250.00 debited from A/c XX1234 to VPA …". This demo compares a rule based parser, two LLMs, the LLMs with checks in code, and the parser with an LLM as fallback, on 58 synthetic Indian bank, card, wallet and UPI SMS. Companion code for a Shipping with AI article.

Everything here is synthetic. Every amount, account number, UPI ID, person's name and reference was made up. Bank names, merchant brands and the banks' public helpline numbers are real, as they appear in real SMS. No real SMS is in this repo.

## The parser

[`transaction-sms-parser`](https://github.com/saurabhgupta050890/transaction-sms-parser) by Saurabh Gupta, MIT licence, version 3.3.3 (pinned in `package.json`). It is free, fast, works offline and needs no key. Its README calls it "a naive implementation using mostly regular expressions" and lists the banks, cards and wallets its own tests came from. One function, `getTransactionInfo(sms)`, returns the account, balance, transaction type, amount, reference and merchant.

I read its source before writing the cases, so I knew some of its rules, and three tricky SMS were written to test rules I had read: `x01` (a refund that says "payment"), `x04` (a credit that mentions a debit card) and `x07` (an amount written with `₹`). The rest follow common real formats. The cases were committed before any model run, and the by group table lets you set the tricky ones aside.

What it is for matters for reading the results. It parses SMS that report a transaction. It doesn't claim to tell a transaction from an OTP, an offer or a reminder, and it gives a type whenever it finds one of its debit or credit words, even with no amount or account in the SMS. Its "phantom transactions" below are what happens if you feed it every SMS your phone gets.

Its README's sample output shows the balance as the amount of a ₹2000 debit. On 3.3.3 the code returns 2000.00 for that SMS (a test here checks it), so only the printed sample is out of date.

## The cases

`data/cases.jsonl`: 58 SMS in English, each labelled by hand, with real bank, card and wallet names in the style of their usual SMS. Most of the banks are on the parser's tested list; SBI, PNB, Canara Bank, SBI Card and Google Pay are not.

| Group | SMS | What's in it |
| :--- | ---: | :--- |
| upi debit | 10 | UPI payments to shops and people |
| upi credit | 8 | UPI money received |
| card | 8 | credit and debit card spends, some with the available limit |
| transfer | 6 | ATM, NEFT, IMPS, ECS, interest |
| wallet | 4 | Paytm, Amazon Pay, LazyPay, Simpl |
| tricky | 10 | a refund, a reversal, a UPI payment that went through after a delay, two cashbacks, `1,25,000.00`, `₹`, `INR 75`, a card bill paid from a bank account, a cash deposit |
| not a transaction | 12 | OTP, money request, upcoming autopay, EMI due, offer, balance alert, declined, failed, statement, loan offer, mandate created, cheque returned |

Each label has `type` (debit, credit or null), `amount`, `account` (digits), `balance` (available balance or limit), `counterparty` (one or more accepted spellings, where null can be one of them) and `reference`. A non transaction is labelled with a null type and nothing else. Tests check that every labelled value appears in its SMS.

Two SMS were removed after a review and before any model run, because no label was fair to both sides: a card bill payment received on the card (`x03`: a credit to the card, a payment to the person) and a dollar spend (`x11`: no rupee amount an expense tracker could record). Their ids are left as gaps.

Every UPI ID in the cases has a dot in its name (`ravi.kumar@okicici`), which is common but not universal.

## Setups

1. **parser:** `transaction-sms-parser` alone.
2. **gpt-oss-120b** and **gpt-oss-20b:** each model alone, on Groq, with a strict JSON schema (`src/prompt.ts`): every field nullable, the type an enum of `debit`, `credit` or null, and the prompt saying null is allowed (the lesson from [`05b`](../05b-strict-schema)). Both models are on Groq's strict mode list (read on 8 December 2026 at https://console.groq.com/docs/structured-outputs). No temperature or reasoning effort is set, so both run on Groq's defaults. The prompt asks for null when the SMS "does not report money that has already moved", without listing kinds of SMS.
3. **+ checks:** the same answers, with the amount, balance, account and reference kept only if they appear in the SMS (`src/checks.ts`). No extra calls. The check is loose where digits repeat: an account's last four digits can also appear inside a reference.
4. **parser, then model + checks:** the parser's answer, unless it has no type or no amount; then the checked model answer for that SMS. No extra calls; the table counts how many SMS would have needed the model. Here it can't remove a phantom transaction, because all of the parser's phantoms came with a type and an amount.

Setups 3 and 4 are built from the same run's model answers, so each run makes 116 calls: 58 SMS for each model.

## Scoring (`src/grade.ts`)

- **On the 46 transactions:** right (type and amount right), wrong type (debit and credit swapped), wrong amount, or missed (no type or no amount).
- **On the 12 non transactions:** right null, or a phantom transaction (any type given).
- **Other fields** on the transactions: account, balance, counterparty (any accepted spelling, ignoring case and edge punctuation) and reference.
- A model reply that is not JSON, or has a type other than debit, credit or null, is a bad reply, never a null. A call that fails (Groq down, a timeout) is counted apart as a failed call.
- Answers are matched to cases by id; grading stops if they don't line up.
- `test/parser-snapshot.json` holds the parser's answer and verdict for every SMS, so its row can be checked without a model.
- Amounts are compared as numbers with two decimals, so `Rs.1,299`, `1299` and `1299.00` match.

## Run it

Needs Node 23.6 or newer (TypeScript runs directly). One dependency: the parser.

```sh
npm install
npm test                           # offline tests of the cases, normaliser, grader, checks, parser snapshot and schema
npm run eval:offline               # scripted stand-in models, only to see the shape of the output
GROQ_API_KEY=... npm run eval      # real run on Groq: openai/gpt-oss-120b and openai/gpt-oss-20b
npm run summary -- results/<run>.json [more runs]
```

## Results

`results/sample-run-2026-12-08-groq-1.json`, `results/sample-run-2026-12-10-groq-2.json` and `results/sample-run-2026-12-10-groq-3.json`: three runs, each sending all 58 SMS to both models through Groq (116 calls a run, no failed calls, no bad replies). Run 1 was on 8 December, right after the cases, setups and grader were committed (`367b76c`); runs 2 and 3 were on 10 December, with no code change in between. A second run started on 8 December stalled on Groq's daily token limit for gpt-oss-120b and was stopped after 30 minutes; it saved nothing, so it is not counted. The parser is deterministic and gave the same answer to every SMS in every run.

Runs 1 / 2 / 3, "right" meaning type and amount right:

| Setup | Right (of 46) | Wrong type | Wrong amount | Missed | Right nulls (of 12) | Phantom transactions | Bad replies | Failed calls | LLM calls per run |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| parser | 34 / 34 / 34 | 5 / 5 / 5 | 0 / 0 / 0 | 7 / 7 / 7 | 3 / 3 / 3 | 9 / 9 / 9 | 0 / 0 / 0 | 0 / 0 / 0 | 0 |
| gpt-oss-120b | 45 / 46 / 45 | 0 / 0 / 0 | 0 / 0 / 0 | 1 / 0 / 1 | 12 / 12 / 12 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 58 |
| gpt-oss-120b + checks | 45 / 46 / 45 | 0 / 0 / 0 | 0 / 0 / 0 | 1 / 0 / 1 | 12 / 12 / 12 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 58 |
| parser, then gpt-oss-120b + checks | 41 / 41 / 41 | 5 / 5 / 5 | 0 / 0 / 0 | 0 / 0 / 0 | 3 / 3 / 3 | 9 / 9 / 9 | 0 / 0 / 0 | 0 / 0 / 0 | 10 |
| gpt-oss-20b | 46 / 46 / 46 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 11 / 12 / 12 | 1 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 58 |
| gpt-oss-20b + checks | 46 / 46 / 46 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 11 / 12 / 12 | 1 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 58 |
| parser, then gpt-oss-20b + checks | 41 / 41 / 41 | 5 / 5 / 5 | 0 / 0 / 0 | 0 / 0 / 0 | 3 / 3 / 3 | 9 / 9 / 9 | 0 / 0 / 0 | 0 / 0 / 0 | 10 |

Other fields right, on the 46 transactions, runs 1 / 2 / 3:

| Setup | account | balance | counterparty | reference |
| :--- | :--- | :--- | :--- | :--- |
| parser | 45 / 45 / 45 | 42 / 42 / 42 | 12 / 12 / 12 | 32 / 32 / 32 |
| gpt-oss-120b | 46 / 46 / 46 | 46 / 46 / 46 | 41 / 39 / 42 | 45 / 45 / 45 |
| gpt-oss-120b + checks | 46 / 46 / 46 | 46 / 46 / 46 | 41 / 39 / 42 | 45 / 45 / 45 |
| parser, then gpt-oss-120b + checks | 45 / 45 / 45 | 42 / 42 / 42 | 17 / 17 / 17 | 33 / 33 / 33 |
| gpt-oss-20b | 46 / 46 / 46 | 46 / 45 / 46 | 40 / 41 / 41 | 42 / 44 / 44 |
| gpt-oss-20b + checks | 46 / 46 / 46 | 46 / 45 / 46 | 40 / 41 / 41 | 42 / 44 / 45 |
| parser, then gpt-oss-20b + checks | 45 / 45 / 45 | 42 / 42 / 42 | 17 / 17 / 17 | 33 / 33 / 33 |

The parser's counterparty count is low for two reasons. It looks for a merchant only after "vpa" or a reference word, so it names none on the card SMS. And when no "VPA" comes before a UPI ID, it finds the ID with a pattern that has no dot, so a dotted ID comes back cut short (`bookhouse.store@okhdfcbank` gives `store@okhdfcbank`); after "VPA" it keeps the ID whole. Every ID in these cases has a dot, which costs it 5 (`u05`, `u08`, `c06`, `c08`, `x05`). Upstream issue [#28](https://github.com/saurabhgupta050890/transaction-sms-parser/issues/28) reports another cleanup step that removes every `x` and every "is " and breaks `@okaxis` and `@axl` IDs (`c05`, `u10`, `x07`), but keeping the `x` alone recovers none of these. Run on edited copies of its code: 12 as it is, 17 with dots allowed, 18 with both. The models' counterparty misses are mostly SMS whose label allows only null (`t01`, `t06`, `w02`, `x04`, `x09`, `x10`, `x12`), where a model named the bank, ATM, card or wallet instead, such as "federal bank" for an interest credit or "hdfc bank atm" for a cash deposit.

Right by group, runs 1 / 2 / 3:

| Setup | upi debit (10) | upi credit (8) | card (8) | transfer (6) | wallet (4) | tricky (10) | not a transaction (12) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| parser | 5 / 5 / 5 | 8 / 8 / 8 | 7 / 7 / 7 | 5 / 5 / 5 | 4 / 4 / 4 | 5 / 5 / 5 | 3 / 3 / 3 |
| gpt-oss-120b | 10 / 10 / 10 | 8 / 8 / 8 | 8 / 8 / 8 | 6 / 6 / 6 | 3 / 4 / 3 | 10 / 10 / 10 | 12 / 12 / 12 |
| gpt-oss-120b + checks | 10 / 10 / 10 | 8 / 8 / 8 | 8 / 8 / 8 | 6 / 6 / 6 | 3 / 4 / 3 | 10 / 10 / 10 | 12 / 12 / 12 |
| parser, then gpt-oss-120b + checks | 10 / 10 / 10 | 8 / 8 / 8 | 7 / 7 / 7 | 6 / 6 / 6 | 4 / 4 / 4 | 6 / 6 / 6 | 3 / 3 / 3 |
| gpt-oss-20b | 10 / 10 / 10 | 8 / 8 / 8 | 8 / 8 / 8 | 6 / 6 / 6 | 4 / 4 / 4 | 10 / 10 / 10 | 11 / 12 / 12 |
| gpt-oss-20b + checks | 10 / 10 / 10 | 8 / 8 / 8 | 8 / 8 / 8 | 6 / 6 / 6 | 4 / 4 / 4 | 10 / 10 / 10 | 11 / 12 / 12 |
| parser, then gpt-oss-20b + checks | 10 / 10 / 10 | 8 / 8 / 8 | 7 / 7 / 7 | 6 / 6 / 6 | 4 / 4 / 4 | 6 / 6 / 6 | 3 / 3 / 3 |

Tokens and rate limit waits, runs 1 / 2 / 3:

| Model | Input tokens | Output tokens | Thinking tokens | Waited on rate limits (s) |
| :--- | :--- | :--- | :--- | :--- |
| gpt-oss-120b | 31440 / 31440 / 31440 | 2709 / 2689 / 2691 | 14929 / 14864 / 14629 | 167 / 178 / 101 |
| gpt-oss-20b | 31440 / 31440 / 31440 | 2706 / 2704 / 2694 | 14904 / 15027 / 14806 | 206 / 233 / 197 |

- **The parser turned 9 of the 12 non transactions into transactions**, in every run: the OTP, the money request, the upcoming Netflix autopay, the loan EMI reminder, the cashback offer, the declined card spend, the failed UPI payment, the card statement and the returned cheque. As noted above, it doesn't claim to filter these; this is what happens if an app feeds it every SMS.
- **On real transactions it was right on 34 of 46.** It missed 7: five with no type (four UPI debits worded "Sent Rs.", from two templates used twice each, and the ATM withdrawal) and two with no amount (`u02`, SBI's "debited by 120.0", and the `₹` SMS, `x07`). It reads "sent to" as a debit only when the two words sit next to each other, and these put the amount and the account between them. The HDFC template (`u01`, `u06`) is already reported upstream as [#26](https://github.com/saurabhgupta050890/transaction-sms-parser/issues/26), closed in May when 3.3.3 fixed its reference number; on 3.3.3 the type is still empty. The Kotak template (`u05`, `u10`) has the same cause. It gave the wrong direction for 5:
  - Three come from the order of its checks: debit words (`payment`, `tran`, `debit`) are checked before credit words, so a refund "for your payment" (`x01`), a cashback "on Kotak Debit Card spends" (`x04`) and a cashback "for your bill payment" (`x10`) read as debits, though each also says "credited" or "refund".
  - A reversal "for the transaction" (`x02`) has no credit word the parser knows ("reversed" is not on its list), and `tran` matches "transaction".
  - A spend on an HSBC card "used for" INR 1,180 (`k07`) misses the `used at` pattern. The parser turns "Credit Card" into `c_card` before it looks, so the credit it finds is the one in "Available credit limit".

  Checking credit words first is not the fix it looks like: run on the parser's own processed text, it fixes `x01`, `x04` and `x10` and breaks two right debits, `u03` and `u09` ("debited … credited to" the payee). Three of the 12 (`x01`, `x04`, `x07`) are the SMS written against rules I had read; set aside, it was right on 34 of 43.
- **Both models were right on 45 or 46 of 46 and left every non transaction empty but one.** gpt-oss-120b returned no type for `w03` ("Rs.349 spent at ZOMATO using LazyPay. Total due: Rs.1,028…") in runs 1 and 3. That one is arguable: it is a pay later spend, and the prompt defines a debit as money that "has already left my account, card or wallet". It is the whole gap between the two models. gpt-oss-20b recorded the upcoming Netflix autopay (`n03`, "will be debited… on 10-12-26") as a debit in run 1. On the money answers, the small model did as well as the large one here.
- **The checks in code changed no money answer.** They changed two values across the three runs: gpt-oss-20b twice wrote the string `"null"` as a reference (`n06` in run 1, `x12` in run 3), and the checks turned it into a real null. Only `x12` is scored, since `n06` is not a transaction. Every other amount, account and reference the models gave appears in its SMS.
- **Parser first, LLM as fallback, fixed the 7 misses but none of the rest.** The fallback runs only when the parser has no type or no amount, so its 5 wrong directions and 9 phantom transactions came through unchanged. It would have called the model for 10 of 58 SMS: its 7 misses and 3 non transactions it had rightly left empty. (This setup reuses the model runs, so it made no calls of its own.)
- **Cost:** each model used 31,440 input tokens a run, plus about 2,700 output and 15,000 thinking tokens.
