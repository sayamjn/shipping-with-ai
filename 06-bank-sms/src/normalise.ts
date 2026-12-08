const MONEY = /^\d+(\.\d+)?$/;

export const money = (value: unknown): string | null => {
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? value.toFixed(2) : null;
  if (typeof value !== "string") return null;
  const bare = value.replace(/₹|rs\.?|inr|usd|,|\s/gi, "");
  return MONEY.test(bare) ? Number(bare).toFixed(2) : null;
};

export const digits = (value: unknown): string | null => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const only = String(value).replace(/\D/g, "");
  return only || null;
};

export const words = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const clean = value.trim().toLowerCase().replace(/\s+/g, " ").replace(/^[\s.,;:!-]+|[\s.,;:!-]+$/g, "");
  return clean || null;
};

export const reference = (value: unknown): string | null => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const clean = String(value).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return clean || null;
};

export const amountsIn = (sms: string): ReadonlySet<string> =>
  new Set(
    [...sms.matchAll(/\d[\d,]*(?:\.\d+)?/g)]
      .map((match) => money(match[0]))
      .filter((amount): amount is string => amount !== null),
  );
