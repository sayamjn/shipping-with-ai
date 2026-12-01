// Ported from my WhatsApp assistant (src/commitments/due.ts). The only change: the
// timezone is a constant here instead of the bot's DIGEST_TZ setting.
const TZ = "Asia/Kolkata";

// Deterministic due-date parser. Turns a freeform `due` string (as the model
// extracted it) into a unix-SECONDS end-of-day deadline in the user's timezone,
// or null. It FAILS CLOSED: anything ambiguous or unrecognized returns null. A
// missing due is strictly better than a guessed one — a false "overdue" shows
// first in !today and is the fastest way to lose the user's trust.

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const IN_N = /^in\s+(\d{1,3})\s+(day|days|week|weeks)$/;
const SHORT = /^(\d{1,3})\s*(d|w)$/;

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  weds: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

interface Ymd {
  y: number;
  m: number;
  d: number;
}

function partsIn(ms: number, opts: Intl.DateTimeFormatOptions): Map<string, number> {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    ...opts,
  }).formatToParts(new Date(ms));
  const map = new Map<string, number>();
  for (const part of parts) {
    if (part.type !== "literal") map.set(part.type, Number(part.value));
  }
  return map;
}

// The calendar date (Y/M/D) shown in DIGEST_TZ at the given instant.
function todayIn(ms: number): Ymd {
  const p = partsIn(ms, { year: "numeric", month: "2-digit", day: "2-digit" });
  return { y: p.get("year") ?? 0, m: p.get("month") ?? 0, d: p.get("day") ?? 0 };
}

// Offset (seconds) of DIGEST_TZ from UTC at the given instant — computed by
// formatting the instant as TZ wall-clock and reading it back as if UTC.
function tzOffsetSeconds(ms: number): number {
  const p = partsIn(ms, {
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const hour = (p.get("hour") ?? 0) % 24; // some ICU renders midnight as 24
  const asUtc = Date.UTC(
    p.get("year") ?? 0,
    (p.get("month") ?? 1) - 1,
    p.get("day") ?? 1,
    hour,
    p.get("minute") ?? 0,
    p.get("second") ?? 0,
  );
  return Math.round((asUtc - ms) / 1000);
}

// Unix seconds for 23:59:59 on the given calendar date in DIGEST_TZ.
function endOfDayUnix({ y, m, d }: Ymd): number {
  const offset = tzOffsetSeconds(Date.UTC(y, m - 1, d, 12, 0, 0));
  return Math.floor(Date.UTC(y, m - 1, d, 23, 59, 59) / 1000) - offset;
}

function addDays({ y, m, d }: Ymd, days: number): Ymd {
  const t = new Date(Date.UTC(y, m - 1, d) + days * 86_400_000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

function weekdayOf({ y, m, d }: Ymd): number {
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function intOrNull(value: string | undefined): number | null {
  if (value === undefined) return null;
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}

export function parseDueTs(due: string | null, nowMs: number): number | null {
  if (!due) return null;
  const raw = due
    .trim()
    .toLowerCase()
    .replace(/^(by|due|before|on|due by|due on)\s+/, "")
    .replace(/[.!?]+$/, "")
    .trim();
  if (!raw) return null;

  const today = todayIn(nowMs);

  const iso = ISO_DATE.exec(raw);
  if (iso) {
    const y = intOrNull(iso[1]);
    const m = intOrNull(iso[2]);
    const d = intOrNull(iso[3]);
    if (y === null || m === null || d === null) return null;
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    return endOfDayUnix({ y, m, d });
  }

  if (raw === "today" || raw === "tonight" || raw === "eod" || raw === "end of day") {
    return endOfDayUnix(today);
  }
  if (raw === "tomorrow" || raw === "tmrw" || raw === "tmw") {
    return endOfDayUnix(addDays(today, 1));
  }
  if (raw === "yesterday") {
    return endOfDayUnix(addDays(today, -1));
  }

  const inN = IN_N.exec(raw);
  if (inN) {
    const n = intOrNull(inN[1]);
    if (n === null) return null;
    const days = (inN[2] ?? "").startsWith("week") ? n * 7 : n;
    return endOfDayUnix(addDays(today, days));
  }

  const short = SHORT.exec(raw);
  if (short) {
    const n = intOrNull(short[1]);
    if (n === null) return null;
    const days = short[2] === "w" ? n * 7 : n;
    return endOfDayUnix(addDays(today, days));
  }

  const target = WEEKDAYS[raw.replace(/^next\s+/, "")];
  if (target !== undefined) {
    let delta = (target - weekdayOf(today) + 7) % 7;
    if (delta === 0) delta = 7; // a bare weekday name means the upcoming one
    return endOfDayUnix(addDays(today, delta));
  }

  return null;
}
