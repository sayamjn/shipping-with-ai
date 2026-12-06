export type Message = { sender: string; body: string };

export type Group = "absolute" | "relative" | "none" | "vague" | "distractor";

export type Case = {
  id: string;
  group: Group;
  chat: string;
  messages: ReadonlyArray<Message>;
  due: string | null;
};

export type Turn = { role: "user"; text: string };

export type JsonSchema = { name: string; schema: Record<string, unknown> };

export type ModelRequest = { system: string; turns: ReadonlyArray<Turn>; schema?: JsonSchema };

export type Usage = { inputTokens: number; outputTokens: number; thinkingTokens?: number };

export type ModelReply = { text?: string; usage: Usage; waitedMs?: number };

export type Model = { name: string; generate: (request: ModelRequest) => Promise<ModelReply> };
