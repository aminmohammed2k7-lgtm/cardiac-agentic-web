// @ts-nocheck
// Twelve-month benzathine penicillin adherence. Rate is received / expected.
// >= 80% is adherent. < 80% is below. Missed and late slots are listed apart
// from the rate. Zero dependencies.

import { addDays, diffDays, parseIsoDate, formatIsoDate } from "./ethiopian-calendar.mjs";

export const ADHERENCE_THRESHOLD = 0.8;
export const DEFAULT_INTERVAL_DAYS = 28;
export const DEFAULT_LATE_AFTER_DAYS = 7;
export const DEFAULT_WINDOW_MONTHS = 12;

function addMonths(iso, delta) {
  const date = parseIsoDate(iso);
  const index = date.month - 1 + delta;
  const year = date.year + Math.floor(index / 12);
  const month = ((index % 12) + 12) % 12 + 1;
  const dim = [0, 31, year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month];
  return formatIsoDate({ year, month, day: Math.min(date.day, dim) });
}

function scheduledDates(anchor, start, end, intervalDays) {
  let cursor = anchor;
  if (diffDays(cursor, start) > 0) {
    const steps = Math.floor(diffDays(cursor, start) / intervalDays);
    cursor = addDays(cursor, steps * intervalDays);
    if (diffDays(cursor, start) > 0) cursor = addDays(cursor, intervalDays);
  }
  const dates = [];
  while (diffDays(cursor, end) >= 0) {
    if (diffDays(start, cursor) >= 0) dates.push(cursor);
    cursor = addDays(cursor, intervalDays);
  }
  return dates;
}

/**
 * Compact 12-month adherence summary.
 *
 * received = injections whose calendar date falls inside the window.
 * expected = schedule slots (anchor + k * interval) inside the window and on or before asOf.
 * rate = received / expected.
 * A slot is missed when no in-window injection falls on the due date through due+lateAfterDays.
 * A matched injection given after the due date is flagged late and still counts as received.
 */
export function summarizeAdherence({
  anchor,
  injections = [],
  asOf,
  intervalDays = DEFAULT_INTERVAL_DAYS,
  windowMonths = DEFAULT_WINDOW_MONTHS,
  lateAfterDays = DEFAULT_LATE_AFTER_DAYS,
} = {}) {
  if (!anchor || !asOf) throw new Error("anchor and asOf are required YYYY-MM-DD dates.");
  if (!Number.isInteger(intervalDays) || intervalDays < 1) throw new Error("intervalDays must be a positive integer.");
  if (!Number.isInteger(windowMonths) || windowMonths < 1 || windowMonths > 24) {
    throw new Error("windowMonths must be an integer from 1 to 24.");
  }
  if (!Number.isInteger(lateAfterDays) || lateAfterDays < 0 || lateAfterDays > intervalDays) {
    throw new Error("lateAfterDays must be an integer from 0 through the interval.");
  }
  const end = formatIsoDate(parseIsoDate(asOf));
  const start = addMonths(end, -windowMonths);
  const anchorIso = formatIsoDate(parseIsoDate(anchor));
  const expectedDates = scheduledDates(anchorIso, start, end, intervalDays);
  const shots = [];
  for (const raw of injections) {
    const iso = formatIsoDate(parseIsoDate(raw));
    if (diffDays(start, iso) >= 0 && diffDays(iso, end) >= 0 && !shots.includes(iso)) shots.push(iso);
  }
  shots.sort();
  const used = new Set();
  const missed = [];
  const late = [];
  for (const slot of expectedDates) {
    let found = -1;
    for (let i = 0; i < shots.length; i += 1) {
      if (used.has(i)) continue;
      const delta = diffDays(slot, shots[i]);
      if (delta >= 0 && delta <= lateAfterDays) {
        found = i;
        break;
      }
    }
    if (found === -1) {
      missed.push(slot);
    } else {
      used.add(found);
      const daysLate = diffDays(slot, shots[found]);
      if (daysLate > 0) late.push({ due: slot, given: shots[found], daysLate });
    }
  }
  const expected = expectedDates.length;
  const received = shots.length;
  const rate = expected === 0 ? null : received / expected;
  const classification = rate === null ? "insufficient" : rate >= ADHERENCE_THRESHOLD ? "adherent" : "below";
  return compactSummary({
    window: { start, end, months: windowMonths },
    anchor: anchorIso,
    intervalDays,
    lateAfterDays,
    threshold: ADHERENCE_THRESHOLD,
    expected,
    received,
    rate,
    classification,
    missed,
    late,
    expectedDates,
    injections: shots,
  });
}

function compactSummary(summary) {
  return {
    ...summary,
    rateRounded: summary.rate === null ? null : Math.round(summary.rate * 1000) / 1000,
    percent: summary.rate === null ? null : Math.round(summary.rate * 100),
    adherent: summary.classification === "adherent",
    belowThreshold: summary.classification === "below",
    missedCount: summary.missed.length,
    lateCount: summary.late.length,
  };
}

export function classifyAdherence(rate) {
  if (rate === null || rate === undefined || Number.isNaN(rate)) return "insufficient";
  return rate >= ADHERENCE_THRESHOLD ? "adherent" : "below";
}
