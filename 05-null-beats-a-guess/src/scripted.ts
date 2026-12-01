import type { Model } from "./types.ts";

export const scriptedModel = (): Model => ({
  name: "scripted (offline stand-in, not a real model): always answers today",
  generate: async () => ({
    text: JSON.stringify({ text: "stand-in", due: "2026-12-01", dueQuote: "today" }),
    usage: { inputTokens: 0, outputTokens: 0 },
  }),
});
