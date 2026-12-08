import { digits, money, reference, words } from "./normalise.ts";
import type { Extraction } from "./types.ts";

export type ParsedReply = { ok: true; extraction: Extraction } | { ok: false; reason: string };

const asType = (value: unknown): Extraction["type"] | undefined => {
  if (value === null) return null;
  if (value === "debit" || value === "credit") return value;
  return undefined;
};

export const parseReply = (text: string | undefined): ParsedReply => {
  if (!text) return { ok: false, reason: "empty reply" };
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: "reply is not JSON" };
  }
  const type = asType(data?.type);
  if (type === undefined) return { ok: false, reason: `type is ${JSON.stringify(data?.type)}` };
  return {
    ok: true,
    extraction: {
      type,
      amount: money(data.amount),
      account: digits(data.account),
      balance: money(data.balance),
      counterparty: words(data.counterparty),
      reference: reference(data.reference),
    },
  };
};
