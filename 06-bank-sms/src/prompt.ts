import type { JsonSchema } from "./types.ts";

export const SYSTEM = "You read Indian bank, card and wallet SMS for an expense tracker. You answer only from what the SMS says.";

export const TASK = [
  "Return ONLY a JSON object with these fields:",
  '"type": "debit" if money has already left my account, card or wallet; "credit" if money has already come in; null if the SMS does not report money that has already moved.',
  '"amount": the transaction amount as digits with two decimals, like "1299.00", or null.',
  '"account": the account, card or wallet digits shown in the SMS, or null.',
  '"balance": the available balance or available limit after the transaction, as digits with two decimals, or null.',
  '"counterparty": the merchant, person or UPI ID on the other side, or null.',
  '"reference": the UPI, IMPS, NEFT, RTGS or transaction reference, or null.',
  "Use null for anything the SMS does not say.",
].join("\n");

export const userMessage = (sms: string) => `SMS:\n${sms}\n\n${TASK}`;

const nullableString = (description: string) => ({ type: ["string", "null"], description });

export const SCHEMA: JsonSchema = {
  name: "transaction",
  schema: {
    type: "object",
    properties: {
      type: { type: ["string", "null"], enum: ["debit", "credit", null], description: "debit, credit, or null if not a completed transaction" },
      amount: nullableString("the transaction amount, digits with two decimals"),
      account: nullableString("the account, card or wallet digits shown"),
      balance: nullableString("available balance or limit after the transaction"),
      counterparty: nullableString("merchant, person or UPI ID on the other side"),
      reference: nullableString("UPI, IMPS, NEFT, RTGS or transaction reference"),
    },
    required: ["type", "amount", "account", "balance", "counterparty", "reference"],
    additionalProperties: false,
  },
};
