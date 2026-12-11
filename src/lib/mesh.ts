import {
  gregorianToEthiopian as gregorianToEthiopianRaw,
  nextBpgDue as nextBpgDueRaw,
} from "../../cardiac-agentic-web/packages/core-tools/ethiopian-calendar.mjs";
import { summarizeAdherence as summarizeAdherenceRaw } from "../../cardiac-agentic-web/packages/core-tools/bpg-adherence.mjs";
import {
  preparePeerCall as preparePeerCallRaw,
  REFUSALS as REFUSALS_RAW,
} from "../../cardiac-agentic-web/packages/core-tools/safety-pii-guard.mjs";
import { lookupFoods as lookupFoodsRaw } from "../../cardiac-agentic-web/packages/core-tools/vitk-ethiopia.mjs";
import {
  bpgNextDue as bpgNextDueRaw,
  convertCalendar as convertCalendarRaw,
  listCardiacCenters as listCardiacCentersRaw,
  vitaminKFoods as vitaminKFoodsRaw,
} from "../../cardiac-agentic-web/origin2-ethio-rhd-reference/reference-data.mjs";

export type Due = {
  nextDue: string;
  status: string;
  daysUntil: number;
  nextDueEthiopian: { label: string };
};

export type Adherence = {
  percent: number | null;
  classification: string;
  received: number;
  expected: number;
  missedCount: number;
  lateCount: number;
};

export type PeerCall = {
  ok: boolean;
  message: string;
  payload: { request: string } | null;
  redactions: string[];
};

export type FoodNote = { id: string; name: string; note: string; vitaminK: string };

export const REFUSALS = REFUSALS_RAW as { en: string; am: string; om: string };

export function nextBpgDue(last: string, asOf: string): Due {
  return (nextBpgDueRaw as unknown as (a: string, b: string, c: number) => Due)(last, asOf, 28);
}

export function gregorianToEthiopian(iso: string): { label: string } {
  return gregorianToEthiopianRaw(iso) as { label: string };
}

export function summarizeAdherence(input: { anchor: string; injections: string[]; asOf: string }): Adherence {
  return (summarizeAdherenceRaw as unknown as (value: typeof input) => Adherence)(input);
}

export function preparePeerCall(input: {
  request: string;
  profile: { name: string; caregiver: string; phone: string; hospitalId: string };
}): PeerCall {
  return (preparePeerCallRaw as unknown as (value: typeof input) => PeerCall)(input);
}

export function lookupFoods(query: string, lang: string): FoodNote[] {
  return (lookupFoodsRaw as unknown as (query: string, lang: string) => FoodNote[])(query, lang);
}

export function convertCalendar(input: { gregorian?: string; ethiopian?: string }) {
  return convertCalendarRaw(input);
}

export function bpgNextDue(input: { lastInjection: string; asOf?: string }) {
  return bpgNextDueRaw(input);
}

export function vitaminKFoods(input: { query: string; lang: string }) {
  return vitaminKFoodsRaw(input);
}

export function listCardiacCenters(input: { city?: string; lang?: string }) {
  return listCardiacCentersRaw(input);
}
