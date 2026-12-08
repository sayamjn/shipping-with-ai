import { getTransactionInfo } from "transaction-sms-parser";
import { digits, money, reference, words } from "./normalise.ts";
import type { Answer, Case, Extraction } from "./types.ts";

export const PARSER = "transaction-sms-parser 3.3.3";

const parse = (sms: string): Extraction => {
  const info = getTransactionInfo(sms);
  return {
    type: info.transaction.type ?? null,
    amount: money(info.transaction.amount),
    account: digits(info.account.number),
    balance: money(info.balance?.available),
    counterparty: words(info.transaction.merchant),
    reference: reference(info.transaction.referenceNo),
  };
};

export const parserAnswer = (item: Case): Answer => {
  try {
    return { id: item.id, extraction: parse(item.sms) };
  } catch (error) {
    return { id: item.id, extraction: null, error: error instanceof Error ? error.message : String(error) };
  }
};
