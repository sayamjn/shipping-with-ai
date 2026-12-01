import { OWNER } from "./data.ts";
import type { Case } from "./types.ts";

export type Parsed = { ok: boolean; due: unknown; dueQuote: unknown };

export const parseReply = (text: string | undefined): Parsed => {
  const start = text?.indexOf("{") ?? -1;
  const end = text?.lastIndexOf("}") ?? -1;
  if (!text || start < 0 || end <= start) return { ok: false, due: null, dueQuote: null };
  try {
    const data = JSON.parse(text.slice(start, end + 1));
    return { ok: true, due: data?.due ?? null, dueQuote: data?.dueQuote ?? null };
  } catch {
    return { ok: false, due: null, dueQuote: null };
  }
};

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const validIsoDate = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const match = ISO_DATE.exec(value.trim());
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const real = date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  return real ? value.trim() : null;
};

const normalise = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export const quoteInOwnWords = (item: Case, quote: unknown) => {
  if (typeof quote !== "string" || !normalise(quote)) return false;
  return item.messages.some((message) => message.sender === OWNER && ` ${normalise(message.body)} `.includes(` ${normalise(quote)} `));
};

export const istDate = (unixSeconds: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(unixSeconds * 1000));
