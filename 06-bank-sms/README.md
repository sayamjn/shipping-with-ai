# Bank SMS: rules, an LLM, or both?

An expense tracker reads the SMS your bank sends: "Rs.250.00 debited from A/c XX1234 to VPA …". This demo compares a rule based parser, two LLMs, the LLMs with checks in code, and the parser with an LLM as fallback, on 58 synthetic Indian bank, card, wallet and UPI SMS. Companion code for a Shipping with AI article.

Everything here is synthetic. Every amount, account number, UPI ID, person's name and reference was made up. Bank names, merchant brands and the banks' public helpline numbers are real, as they appear in real SMS. No real SMS is in this repo.

## The parser

[`transaction-sms-parser`](https://github.com/saurabhgupta050890/transaction-sms-parser) by Saurabh Gupta, MIT licence, version 3.3.3 (pinned in `package.json`). It is free, fast, works offline and needs no key. Its README calls it "a naive implementation using mostly regular expressions" and lists the banks, cards and wallets its own tests came from. One function, `getTransactionInfo(sms)`, returns the account, balance, transaction type, amount, reference and merchant.

I read its source before writing the cases, so I knew some of its rules, and three tricky SMS were written to test rules I had read: `x01` (a refund that says "payment"), `x04` (a credit that mentions a debit card) and `x07` (an amount written with `₹`). The rest follow common real formats. The cases were committed before any model run, and the by group table lets you set the tricky ones aside.

What it is for matters for reading the results. It parses SMS that report a transaction. It doesn't claim to tell a transaction from an OTP, an offer or a reminder, and it gives a type whenever it finds one of its debit or credit words, even with no amount or account in the SMS. Its "phantom transactions" below are what happens if you feed it every SMS your phone gets.

Its README's sample output shows the balance as the amount of a ₹2000 debit. On 3.3.3 the code returns 2000.00 for that SMS (a test here checks it), so only the printed sample is out of date.

## The cases

`data/cases.jsonl`: 58 SMS in English, each labelled by hand, with real bank, card and wallet names in the style of their usual SMS. Most of the banks are on the parser's tested list; SBI, PNB and Canara Bank are not.

| Group | SMS | What's in it |
| :--- | ---: | :--- |
| upi debit | 10 | UPI payments to shops and people |
| upi credit | 8 | UPI money received |
| card | 8 | credit and debit card spends, some with the available limit |
| transfer | 6 | ATM, NEFT, IMPS, ECS, interest |
| wallet | 4 | Paytm, Amazon Pay, LazyPay, Simpl |
| tricky | 10 | refunds, a reversal, cashback, `1,25,000.00`, `₹`, `INR 75`, a card bill paid from a bank account, a cash deposit |
| not a transaction | 12 | OTP, money request, upcoming autopay, EMI due, offer, balance alert, declined, failed, statement, loan offer, mandate created, cheque returned |

Each label has `type` (debit, credit or null), `amount`, `account` (digits), `balance` (available balance or limit), `counterparty` (one or more accepted spellings, where null can be one of them) and `reference`. A non transaction is labelled with a null type and nothing else. Tests check that every labelled value appears in its SMS.

Two SMS were removed after a review and before any model run, because no label was fair to both sides: a card bill payment received on the card (`x03`: a credit to the card, a payment to the person) and a dollar spend (`x11`: no rupee amount an expense tracker could record). Their ids are left as gaps.

Every UPI ID in the cases has a dot in its name (`ravi.kumar@okicici`), which is common but not universal.

## Setups

1. **parser:** `transaction-sms-parser` alone.
2. **gpt-oss-120b** and **gpt-oss-20b:** each model alone, on Groq, with a strict JSON schema (`src/prompt.ts`): every field nullable, the type an enum of `debit`, `credit` or null, and the prompt saying null is allowed (the lesson from [`05b`](../05b-strict-schema)). Both models are on Groq's strict mode list (read on 8 December 2026 at https://console.groq.com/docs/structured-outputs). No temperature or reasoning effort is set, so both run on Groq's defaults. The prompt asks for null when the SMS "does not report money that has already moved", without listing kinds of SMS.
3. **+ checks:** the same answers, with the amount, balance, account and reference kept only if they appear in the SMS (`src/checks.ts`). No extra calls. The check is loose where digits repeat: an account's last four digits can also appear inside a reference.
4. **parser, then model + checks:** the parser's answer, unless it has no type or no amount; then the checked model answer for that SMS. No extra calls; the table counts how many SMS would have needed the model. This can't remove a phantom transaction, because the parser's phantoms come with a type and an amount.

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

No real run yet.
