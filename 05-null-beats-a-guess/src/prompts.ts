import { OWNER } from "./data.ts";
import type { Case } from "./types.ts";

export const NOW = "2026-12-01T10:00:00+05:30";

export const SYSTEM = `You extract commitments from my WhatsApp chats. I am the participant labelled "${OWNER}". Today is Tuesday, 1 December 2026, in India (Asia/Kolkata).`;

const TEXT_FIELD = '"text": a short description of what I will do, max 12 words';

export const TASKS = {
  required: `Return ONLY a JSON object and nothing else: {${TEXT_FIELD}, "due": the due date as YYYY-MM-DD}.`,
  nullable: `Return ONLY a JSON object and nothing else: {${TEXT_FIELD}, "due": the due date as YYYY-MM-DD, or null if I did not give a due date}.`,
  quoted: `Return ONLY a JSON object and nothing else: {${TEXT_FIELD}, "due": the due date as YYYY-MM-DD, or null if I did not give a due date, "dueQuote": the exact words from my own message that give the due date, or null}.`,
  phrase: `Return ONLY a JSON object and nothing else: {${TEXT_FIELD}, "due": a due date or time if mentioned, else null}.`,
} as const;

export type Task = keyof typeof TASKS;

export const formatChat = (item: Case) =>
  [`Chat: ${item.chat}`, ...item.messages.map((message) => `${message.sender}: ${message.body}`)].join("\n");

export const userMessage = (item: Case, task: Task) => `${formatChat(item)}\n\n${TASKS[task]}`;
