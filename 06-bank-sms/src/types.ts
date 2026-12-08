export type TxType = "debit" | "credit";

export type Group = "upi debit" | "upi credit" | "card" | "transfer" | "wallet" | "not a transaction" | "tricky";

export type Extraction = {
  type: TxType | null;
  amount: string | null;
  account: string | null;
  balance: string | null;
  counterparty: string | null;
  reference: string | null;
};

export type Label = Omit<Extraction, "counterparty"> & { counterparty: ReadonlyArray<string | null> | null };

export type Case = { id: string; group: Group; bank: string; sms: string; label: Label };

export type Answer = { id: string; extraction: Extraction | null; reply?: string; error?: string };

export type JsonSchema = { name: string; schema: Record<string, unknown> };

export type ModelRequest = { system: string; user: string; schema: JsonSchema };

export type Usage = { inputTokens: number; outputTokens: number; thinkingTokens?: number };

export type ModelReply = { text?: string; usage: Usage; waitedMs?: number };

export type Model = { name: string; generate: (request: ModelRequest) => Promise<ModelReply> };
