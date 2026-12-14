// @ts-nocheck
// Bidirectional Ethiopian (Ge'ez) calendar <-> Gregorian ISO dates, plus the
// 28-day benzathine penicillin G next-due helper. Zero dependencies.
// Dates are calendar dates (YYYY-MM-DD), not timestamps. All math is UTC-free
// integer arithmetic so a browser and Node agree.

export const ETHIOPIAN_MONTHS = [
  { index: 1, en: "Meskerem", am: "መስከረም", om: "Meskerem", days: 30 },
  { index: 2, en: "Tikimt", am: "ጥቅምት", om: "Tikimt", days: 30 },
  { index: 3, en: "Hidar", am: "ኅዳር", om: "Hidar", days: 30 },
  { index: 4, en: "Tahsas", am: "ታኅሣሥ", om: "Tahsas", days: 30 },
  { index: 5, en: "Tir", am: "ጥር", om: "Tir", days: 30 },
  { index: 6, en: "Yekatit", am: "የካቲት", om: "Yekatit", days: 30 },
  { index: 7, en: "Megabit", am: "መጋቢት", om: "Megabit", days: 30 },
  { index: 8, en: "Miazia", am: "ሚያዝያ", om: "Miazia", days: 30 },
  { index: 9, en: "Ginbot", am: "ግንቦት", om: "Ginbot", days: 30 },
  { index: 10, en: "Sene", am: "ሰኔ", om: "Sene", days: 30 },
  { index: 11, en: "Hamle", am: "ሐምሌ", om: "Hamle", days: 30 },
  { index: 12, en: "Nehase", am: "ነሐሴ", om: "Nehase", days: 30 },
  { index: 13, en: "Pagume", am: "ጳጉሜ", om: "Pagume", days: 5 },
];

const MONTH_BY_NAME = new Map();
for (const month of ETHIOPIAN_MONTHS) {
  for (const key of ["en", "am", "om"]) MONTH_BY_NAME.set(month[key].toLowerCase(), month);
}

// JDN of Meskerem 1, year 1 EE. Calibrated so 1 Meskerem 2017 EE is 2024-09-11 GC
// and 1 Meskerem 2016 EE is 2023-09-12 GC (the year before a Gregorian leap year).
const ETHIOPIAN_EPOCH_JDN = 1724221;

export function isGregorianLeap(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function isEthiopianLeap(year) {
  return year % 4 === 3;
}

export function daysInGregorianMonth(year, month) {
  return [0, 31, isGregorianLeap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month];
}

export function daysInEthiopianMonth(year, month) {
  if (month < 1 || month > 13) throw new Error(`Ethiopian month ${month} is out of range.`);
  if (month === 13) return isEthiopianLeap(year) ? 6 : 5;
  return 30;
}

export function gregorianToJdn(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

export function jdnToGregorian(jdn) {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

function daysBeforeEthiopianYear(year) {
  const y = year - 1;
  return y * 365 + Math.floor((y + 1) / 4);
}

export function ethiopianToJdn(year, month, day) {
  const maxDay = daysInEthiopianMonth(year, month);
  if (day < 1 || day > maxDay) {
    throw new Error(`Ethiopian date ${year}-${month}-${day} is not a real day.`);
  }
  return ETHIOPIAN_EPOCH_JDN + daysBeforeEthiopianYear(year) + (month - 1) * 30 + (day - 1);
}

export function jdnToEthiopian(jdn) {
  const offset = jdn - ETHIOPIAN_EPOCH_JDN;
  if (offset < 0) throw new Error("Date is before the Ethiopian epoch used here.");
  let year = Math.floor(offset / 365.25) + 1;
  while (daysBeforeEthiopianYear(year + 1) <= offset) year += 1;
  while (daysBeforeEthiopianYear(year) > offset) year -= 1;
  const dayOfYear = offset - daysBeforeEthiopianYear(year);
  const month = Math.floor(dayOfYear / 30) + 1;
  const day = (dayOfYear % 30) + 1;
  if (month > 13 || day > daysInEthiopianMonth(year, month)) {
    throw new Error("Could not convert JDN to an Ethiopian date.");
  }
  return { year, month, day };
}

export function parseIsoDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
  if (!match) throw new Error(`Expected a Gregorian date as YYYY-MM-DD, got "${iso}".`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInGregorianMonth(year, month)) {
    throw new Error(`Gregorian date ${iso} is not a real day.`);
  }
  return { year, month, day };
}

export function formatIsoDate(parts) {
  const month = String(parts.month).padStart(2, "0");
  const day = String(parts.day).padStart(2, "0");
  return `${parts.year}-${month}-${day}`;
}

export function gregorianToEthiopian(iso, lang = "en") {
  const g = typeof iso === "string" ? parseIsoDate(iso) : iso;
  const eth = jdnToEthiopian(gregorianToJdn(g.year, g.month, g.day));
  const code = lang === "am" || lang === "om" || lang === "en" ? lang : "en";
  return formatEthiopian(eth, code);
}

export function ethiopianToGregorian(eth) {
  const parts = normalizeEthiopian(eth);
  const g = jdnToGregorian(ethiopianToJdn(parts.year, parts.month, parts.day));
  return {
    ...g,
    iso: formatIsoDate(g),
  };
}

export function normalizeEthiopian(value) {
  if (typeof value === "string") {
    const named = /^(\d{1,2})\s+(\S+)\s+(\d{3,4})$/.exec(value.trim());
    if (named) {
      const month = MONTH_BY_NAME.get(named[2].toLowerCase());
      if (!month) throw new Error(`Unknown Ethiopian month "${named[2]}".`);
      return { year: Number(named[3]), month: month.index, day: Number(named[1]) };
    }
    const numeric = /^(\d{3,4})-(\d{1,2})-(\d{1,2})$/.exec(value.trim());
    if (numeric) {
      return { year: Number(numeric[1]), month: Number(numeric[2]), day: Number(numeric[3]) };
    }
    throw new Error(`Expected an Ethiopian date like "2 Tahsas 2019" or "2019-04-02", got "${value}".`);
  }
  return { year: Number(value.year), month: Number(value.month), day: Number(value.day) };
}

export function formatEthiopian(parts, lang = "en") {
  const month = ETHIOPIAN_MONTHS[parts.month - 1];
  const name = month[lang] || month.en;
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    monthName: name,
    pagume: parts.month === 13,
    leapYear: isEthiopianLeap(parts.year),
    label: `${parts.day} ${name} ${parts.year}`,
    isoLike: `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`,
  };
}

export function addDays(iso, days) {
  const g = parseIsoDate(iso);
  const next = jdnToGregorian(gregorianToJdn(g.year, g.month, g.day) + days);
  return formatIsoDate(next);
}

export function diffDays(fromIso, toIso) {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  return gregorianToJdn(b.year, b.month, b.day) - gregorianToJdn(a.year, a.month, a.day);
}

const BPG_INTERVAL_DAYS = 28;

/**
 * Next benzathine penicillin G date, 28 days after the last injection.
 * Status is overdue, due, or upcoming relative to asOf (default: the last date's own next date is still computed).
 */
export function nextBpgDue(lastInjectionIso, asOfIso = lastInjectionIso, intervalDays = BPG_INTERVAL_DAYS) {
  if (!Number.isInteger(intervalDays) || intervalDays < 1 || intervalDays > 56) {
    throw new Error("intervalDays must be an integer from 1 to 56.");
  }
  const last = formatIsoDate(parseIsoDate(lastInjectionIso));
  const asOf = formatIsoDate(parseIsoDate(asOfIso));
  const nextDue = addDays(last, intervalDays);
  const daysUntil = diffDays(asOf, nextDue);
  let status = "upcoming";
  if (daysUntil === 0) status = "due";
  else if (daysUntil < 0) status = "overdue";
  const eth = gregorianToEthiopian(nextDue);
  return {
    lastInjection: last,
    nextDue,
    intervalDays,
    asOf,
    daysUntil,
    status,
    nextDueEthiopian: eth,
  };
}

export const BPG_DEFAULT_INTERVAL_DAYS = BPG_INTERVAL_DAYS;

/**
 * The Pagume date nearest to asOf, and the injection 28 days before it.
 * During Meskerem through Nehase this is the Pagume that just ended.
 * During Pagume it is a day in the current Pagume.
 */
export function pagumeWindow(asOfIso) {
  const asOf = formatIsoDate(parseIsoDate(asOfIso));
  const eth = gregorianToEthiopian(asOf);
  const year = eth.month === 13 ? eth.year : eth.year - 1;
  const day = eth.month === 13 ? eth.day : daysInEthiopianMonth(year, 13);
  const pagumeIso = ethiopianToGregorian({ year, month: 13, day }).iso;
  const lastInjection = addDays(pagumeIso, -BPG_INTERVAL_DAYS);
  const due = nextBpgDue(lastInjection, pagumeIso);
  return { asOf, year, day, pagumeIso, lastInjection, due };
}
