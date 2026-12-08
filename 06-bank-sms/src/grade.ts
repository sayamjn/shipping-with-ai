import { digits, reference } from "./normalise.ts";
import type { Answer, Case, Extraction } from "./types.ts";

export type Verdict = "right" | "wrong type" | "wrong amount" | "missed" | "right null" | "phantom" | "bad reply" | "failed call";

export const FIELDS = ["account", "balance", "counterparty", "reference"] as const;

export type Field = (typeof FIELDS)[number];

export type Grade = { id: string; group: Case["group"]; verdict: Verdict; fields: Record<Field, boolean> | null };

const moneyVerdict = (item: Case, extraction: Extraction): Verdict => {
  const { label } = item;
  if (label.type === null) return extraction.type === null ? "right null" : "phantom";
  if (extraction.type === null) return "missed";
  if (extraction.type !== label.type) return "wrong type";
  if (extraction.amount === null) return "missed";
  return extraction.amount === label.amount ? "right" : "wrong amount";
};

const fieldsRight = (item: Case, extraction: Extraction): Record<Field, boolean> => {
  const { label } = item;
  return {
    account: extraction.account === digits(label.account),
    balance: extraction.balance === label.balance,
    counterparty: label.counterparty === null ? extraction.counterparty === null : label.counterparty.includes(extraction.counterparty),
    reference: extraction.reference === reference(label.reference),
  };
};

export const gradeAnswer = (item: Case, answer: Answer): Grade => {
  if (answer.id !== item.id) throw new Error(`answer ${answer.id} graded against case ${item.id}`);
  if (!answer.extraction) return { id: item.id, group: item.group, verdict: answer.reply === undefined ? "failed call" : "bad reply", fields: null };
  const verdict = moneyVerdict(item, answer.extraction);
  const fields = item.label.type === null ? null : fieldsRight(item, answer.extraction);
  return { id: item.id, group: item.group, verdict, fields };
};
