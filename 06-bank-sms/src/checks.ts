import { amountsIn, reference } from "./normalise.ts";
import type { Answer, Case, Extraction } from "./types.ts";

const keepIf = <T>(value: T | null, ok: boolean): T | null => (value !== null && ok ? value : null);

export const checkAgainstSms = (sms: string, extraction: Extraction): Extraction => {
  const amounts = amountsIn(sms);
  const compact = reference(sms) ?? "";
  return {
    ...extraction,
    amount: keepIf(extraction.amount, extraction.amount !== null && amounts.has(extraction.amount)),
    balance: keepIf(extraction.balance, extraction.balance !== null && amounts.has(extraction.balance)),
    account: keepIf(extraction.account, extraction.account !== null && sms.includes(extraction.account)),
    reference: keepIf(extraction.reference, extraction.reference !== null && compact.includes(extraction.reference)),
  };
};

export const withChecks = (item: Case, answer: Answer): Answer =>
  answer.extraction ? { ...answer, extraction: checkAgainstSms(item.sms, answer.extraction) } : answer;

export const needsFallback = (answer: Answer) => !answer.extraction || answer.extraction.type === null || answer.extraction.amount === null;
