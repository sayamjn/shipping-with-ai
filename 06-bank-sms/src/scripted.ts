import type { Model } from "./types.ts";

export const scriptedModel = (name = "scripted"): Model => ({
  name: `${name} (offline stand-in, not a real model): always a 100.00 debit`,
  generate: async () => ({
    text: JSON.stringify({ type: "debit", amount: "100.00", account: null, balance: null, counterparty: null, reference: null }),
    usage: { inputTokens: 0, outputTokens: 0 },
  }),
});
