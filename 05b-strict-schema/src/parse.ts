export type Parsed = { ok: boolean; due: unknown };

export const parseReply = (text: string | undefined): Parsed => {
  const start = text?.indexOf("{") ?? -1;
  const end = text?.lastIndexOf("}") ?? -1;
  if (!text || start < 0 || end <= start) return { ok: false, due: null };
  try {
    const data = JSON.parse(text.slice(start, end + 1));
    return { ok: true, due: data?.due ?? null };
  } catch {
    return { ok: false, due: null };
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
