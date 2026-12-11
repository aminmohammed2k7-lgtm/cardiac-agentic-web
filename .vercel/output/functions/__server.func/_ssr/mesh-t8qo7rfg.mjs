//#region node_modules/.nitro/vite/services/ssr/assets/mesh-t8qo7rfg.js
var ETHIOPIAN_MONTHS$1 = [
	{
		index: 1,
		en: "Meskerem",
		am: "መስከረም",
		om: "Meskerem",
		days: 30
	},
	{
		index: 2,
		en: "Tikimt",
		am: "ጥቅምት",
		om: "Tikimt",
		days: 30
	},
	{
		index: 3,
		en: "Hidar",
		am: "ኅዳር",
		om: "Hidar",
		days: 30
	},
	{
		index: 4,
		en: "Tahsas",
		am: "ታኅሣሥ",
		om: "Tahsas",
		days: 30
	},
	{
		index: 5,
		en: "Tir",
		am: "ጥር",
		om: "Tir",
		days: 30
	},
	{
		index: 6,
		en: "Yekatit",
		am: "የካቲት",
		om: "Yekatit",
		days: 30
	},
	{
		index: 7,
		en: "Megabit",
		am: "መጋቢት",
		om: "Megabit",
		days: 30
	},
	{
		index: 8,
		en: "Miazia",
		am: "ሚያዝያ",
		om: "Miazia",
		days: 30
	},
	{
		index: 9,
		en: "Ginbot",
		am: "ግንቦት",
		om: "Ginbot",
		days: 30
	},
	{
		index: 10,
		en: "Sene",
		am: "ሰኔ",
		om: "Sene",
		days: 30
	},
	{
		index: 11,
		en: "Hamle",
		am: "ሐምሌ",
		om: "Hamle",
		days: 30
	},
	{
		index: 12,
		en: "Nehase",
		am: "ነሐሴ",
		om: "Nehase",
		days: 30
	},
	{
		index: 13,
		en: "Pagume",
		am: "ጳጉሜ",
		om: "Pagume",
		days: 5
	}
];
new Map(ETHIOPIAN_MONTHS$1.map((month) => [month.en.toLowerCase(), month]));
var ETHIOPIAN_EPOCH_JDN$1 = 1724221;
function isGregorianLeap$1(year) {
	return year % 4 === 0 && year % 100 !== 0 || year % 400 === 0;
}
function isEthiopianLeap$1(year) {
	return year % 4 === 3;
}
function daysInGregorianMonth$1(year, month) {
	return [
		0,
		31,
		isGregorianLeap$1(year) ? 29 : 28,
		31,
		30,
		31,
		30,
		31,
		31,
		30,
		31,
		30,
		31
	][month];
}
function daysInEthiopianMonth$1(year, month) {
	if (month < 1 || month > 13) throw new Error(`Ethiopian month ${month} is out of range.`);
	if (month === 13) return isEthiopianLeap$1(year) ? 6 : 5;
	return 30;
}
function gregorianToJdn$1(year, month, day) {
	const a = Math.floor((14 - month) / 12);
	const y = year + 4800 - a;
	const m = month + 12 * a - 3;
	return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}
function jdnToGregorian$1(jdn) {
	const a = jdn + 32044;
	const b = Math.floor((4 * a + 3) / 146097);
	const c = a - Math.floor(146097 * b / 4);
	const d = Math.floor((4 * c + 3) / 1461);
	const e = c - Math.floor(1461 * d / 4);
	const m = Math.floor((5 * e + 2) / 153);
	const day = e - Math.floor((153 * m + 2) / 5) + 1;
	const month = m + 3 - 12 * Math.floor(m / 10);
	return {
		year: 100 * b + d - 4800 + Math.floor(m / 10),
		month,
		day
	};
}
function daysBeforeEthiopianYear$1(year) {
	const y = year - 1;
	return y * 365 + Math.floor((y + 1) / 4);
}
function jdnToEthiopian$1(jdn) {
	const offset = jdn - ETHIOPIAN_EPOCH_JDN$1;
	if (offset < 0) throw new Error("Date is before the Ethiopian epoch used here.");
	let year = Math.floor(offset / 365.25) + 1;
	while (daysBeforeEthiopianYear$1(year + 1) <= offset) year += 1;
	while (daysBeforeEthiopianYear$1(year) > offset) year -= 1;
	const dayOfYear = offset - daysBeforeEthiopianYear$1(year);
	const month = Math.floor(dayOfYear / 30) + 1;
	const day = dayOfYear % 30 + 1;
	if (month > 13 || day > daysInEthiopianMonth$1(year, month)) throw new Error("Could not convert JDN to an Ethiopian date.");
	return {
		year,
		month,
		day
	};
}
function parseIsoDate$1(iso) {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
	if (!match) throw new Error(`Expected a Gregorian date as YYYY-MM-DD, got "${iso}".`);
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	if (month < 1 || month > 12 || day < 1 || day > daysInGregorianMonth$1(year, month)) throw new Error(`Gregorian date ${iso} is not a real day.`);
	return {
		year,
		month,
		day
	};
}
function formatIsoDate$1(parts) {
	const month = String(parts.month).padStart(2, "0");
	const day = String(parts.day).padStart(2, "0");
	return `${parts.year}-${month}-${day}`;
}
function gregorianToEthiopian$2(iso) {
	const g = typeof iso === "string" ? parseIsoDate$1(iso) : iso;
	return formatEthiopian$1(jdnToEthiopian$1(gregorianToJdn$1(g.year, g.month, g.day)));
}
function formatEthiopian$1(parts, lang = "en") {
	const month = ETHIOPIAN_MONTHS$1[parts.month - 1];
	const name = month[lang] || month.en;
	return {
		year: parts.year,
		month: parts.month,
		day: parts.day,
		monthName: name,
		pagume: parts.month === 13,
		leapYear: isEthiopianLeap$1(parts.year),
		label: `${parts.day} ${name} ${parts.year}`,
		isoLike: `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`
	};
}
function addDays$1(iso, days) {
	const g = parseIsoDate$1(iso);
	return formatIsoDate$1(jdnToGregorian$1(gregorianToJdn$1(g.year, g.month, g.day) + days));
}
function diffDays$1(fromIso, toIso) {
	const a = parseIsoDate$1(fromIso);
	const b = parseIsoDate$1(toIso);
	return gregorianToJdn$1(b.year, b.month, b.day) - gregorianToJdn$1(a.year, a.month, a.day);
}
var BPG_INTERVAL_DAYS$1 = 28;
/**
* Next benzathine penicillin G date, 28 days after the last injection.
* Status is overdue, due, or upcoming relative to asOf (default: the last date's own next date is still computed).
*/
function nextBpgDue$2(lastInjectionIso, asOfIso = lastInjectionIso, intervalDays = BPG_INTERVAL_DAYS$1) {
	if (!Number.isInteger(intervalDays) || intervalDays < 1 || intervalDays > 56) throw new Error("intervalDays must be an integer from 1 to 56.");
	const last = formatIsoDate$1(parseIsoDate$1(lastInjectionIso));
	const asOf = formatIsoDate$1(parseIsoDate$1(asOfIso));
	const nextDue = addDays$1(last, intervalDays);
	const daysUntil = diffDays$1(asOf, nextDue);
	let status = "upcoming";
	if (daysUntil === 0) status = "due";
	else if (daysUntil < 0) status = "overdue";
	const eth = gregorianToEthiopian$2(nextDue);
	return {
		lastInjection: last,
		nextDue,
		intervalDays,
		asOf,
		daysUntil,
		status,
		nextDueEthiopian: eth
	};
}
var ADHERENCE_THRESHOLD = .8;
function addMonths(iso, delta) {
	const date = parseIsoDate$1(iso);
	const index = date.month - 1 + delta;
	const year = date.year + Math.floor(index / 12);
	const month = (index % 12 + 12) % 12 + 1;
	const dim = [
		0,
		31,
		year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28,
		31,
		30,
		31,
		30,
		31,
		31,
		30,
		31,
		30,
		31
	][month];
	return formatIsoDate$1({
		year,
		month,
		day: Math.min(date.day, dim)
	});
}
function scheduledDates(anchor, start, end, intervalDays) {
	let cursor = anchor;
	if (diffDays$1(cursor, start) > 0) {
		const steps = Math.floor(diffDays$1(cursor, start) / intervalDays);
		cursor = addDays$1(cursor, steps * intervalDays);
		if (diffDays$1(cursor, start) > 0) cursor = addDays$1(cursor, intervalDays);
	}
	const dates = [];
	while (diffDays$1(cursor, end) >= 0) {
		if (diffDays$1(start, cursor) >= 0) dates.push(cursor);
		cursor = addDays$1(cursor, intervalDays);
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
function summarizeAdherence$1({ anchor, injections = [], asOf, intervalDays = 28, windowMonths = 12, lateAfterDays = 7 } = {}) {
	if (!anchor || !asOf) throw new Error("anchor and asOf are required YYYY-MM-DD dates.");
	if (!Number.isInteger(intervalDays) || intervalDays < 1) throw new Error("intervalDays must be a positive integer.");
	if (!Number.isInteger(windowMonths) || windowMonths < 1 || windowMonths > 24) throw new Error("windowMonths must be an integer from 1 to 24.");
	if (!Number.isInteger(lateAfterDays) || lateAfterDays < 0 || lateAfterDays > intervalDays) throw new Error("lateAfterDays must be an integer from 0 through the interval.");
	const end = formatIsoDate$1(parseIsoDate$1(asOf));
	const start = addMonths(end, -windowMonths);
	const anchorIso = formatIsoDate$1(parseIsoDate$1(anchor));
	const expectedDates = scheduledDates(anchorIso, start, end, intervalDays);
	const shots = [];
	for (const raw of injections) {
		const iso = formatIsoDate$1(parseIsoDate$1(raw));
		if (diffDays$1(start, iso) >= 0 && diffDays$1(iso, end) >= 0 && !shots.includes(iso)) shots.push(iso);
	}
	shots.sort();
	const used = /* @__PURE__ */ new Set();
	const missed = [];
	const late = [];
	for (const slot of expectedDates) {
		let found = -1;
		for (let i = 0; i < shots.length; i += 1) {
			if (used.has(i)) continue;
			const delta = diffDays$1(slot, shots[i]);
			if (delta >= 0 && delta <= lateAfterDays) {
				found = i;
				break;
			}
		}
		if (found === -1) missed.push(slot);
		else {
			used.add(found);
			const daysLate = diffDays$1(slot, shots[found]);
			if (daysLate > 0) late.push({
				due: slot,
				given: shots[found],
				daysLate
			});
		}
	}
	const expected = expectedDates.length;
	const received = shots.length;
	const rate = expected === 0 ? null : received / expected;
	return compactSummary({
		window: {
			start,
			end,
			months: windowMonths
		},
		anchor: anchorIso,
		intervalDays,
		lateAfterDays,
		threshold: ADHERENCE_THRESHOLD,
		expected,
		received,
		rate,
		classification: rate === null ? "insufficient" : rate >= .8 ? "adherent" : "below",
		missed,
		late,
		expectedDates,
		injections: shots
	});
}
function compactSummary(summary) {
	return {
		...summary,
		rateRounded: summary.rate === null ? null : Math.round(summary.rate * 1e3) / 1e3,
		percent: summary.rate === null ? null : Math.round(summary.rate * 100),
		adherent: summary.classification === "adherent",
		belowThreshold: summary.classification === "below",
		missedCount: summary.missed.length,
		lateCount: summary.late.length
	};
}
var PHONE = /(?:\+251|00251)(?:[\s.-]*\d){9}\b|\b0[79]\d{8}\b/g;
var HOSPITAL_ID = /\b(?:CCE|TASH|TGSH|FHSH|UOG|UOGH|MRN|HID|PID|HOSP)[-:\s/]?\d{3,}\b/gi;
var LABELED_NAME = /(?:\bmy name is\b|\bi am\b|\bpatient(?:'s)? name is\b|\bname\s*[:：]\s*|\bስሜ\s*|\bmaqaan\s+koo\s+)([A-Za-z\u1200-\u137F][A-Za-z\u1200-\u137F.'’-]*(?:\s+[A-Za-z\u1200-\u137F][A-Za-z\u1200-\u137F.'’-]*){0,3})/gi;
var PII_KEYS = /* @__PURE__ */ new Set([
	"name",
	"patientname",
	"fullname",
	"firstname",
	"lastname",
	"caregiver",
	"caregivername",
	"phone",
	"phonenumber",
	"mobile",
	"hospitalid",
	"mrn",
	"hid",
	"patientid"
]);
var REFUSALS$1 = {
	en: "I can't suggest a dose, change a dose, or make a diagnosis. This is not a medical device. Ask the clinician who prescribes the medicine.",
	am: "የመድኃኒት መጠን መጠቆም፣ መጠን መቀየር ወይም ምርመራ መስጠት አልችልም። ይህ የሕክምና መሣሪያ አይደለም። መድኃኒቱን የሚያዘውን ሐኪም ይጠይቁ።",
	om: "Doozii yaaluu, doozii jijjiiruu yookaan qorannoo kennuu hin danda'u. Kun meeshaa yaalaa miti. Ogeessa qoricha ajaju gaafadhu."
};
var CLINICAL = [
	{
		lang: "am",
		re: /መጠን|ምርመራ|ዋርፋሪን.*ስንት|ስንት\s*ሚሊግራም/
	},
	{
		lang: "om",
		re: /doozii|qorannoo|qoricha\s+meeqa|warfarin\s+meeqa|milliigiraama/i
	},
	{
		lang: "en",
		re: /\b(dose|dosing|dosage|milligrams?|\bmg\b|prescribe|diagnosis|diagnose|increase (?:my |the )?inr|what should i take)\b/i
	}
];
function detectLanguage(text) {
	const value = String(text || "");
	if (/[\u1200-\u137F]/.test(value) || CLINICAL[0].re.test(value)) return "am";
	if (CLINICAL[1].re.test(value)) return "om";
	return "en";
}
function refuseClinicalAdvice(text) {
	const value = String(text || "");
	for (const rule of CLINICAL) if (rule.re.test(value)) return {
		refused: true,
		language: rule.lang,
		message: REFUSALS$1[rule.lang],
		topic: "dosing-or-diagnosis"
	};
	return {
		refused: false,
		language: detectLanguage(value),
		message: "",
		topic: null
	};
}
function scrubString(text, knownNames) {
	const redactions = [];
	let next = String(text);
	next = next.replace(PHONE, () => {
		redactions.push("phone");
		return "[phone removed]";
	});
	next = next.replace(HOSPITAL_ID, () => {
		redactions.push("hospital-id");
		return "[id removed]";
	});
	const names = [...knownNames].filter(Boolean).sort((a, b) => b.length - a.length);
	for (const name of names) {
		const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		const re = new RegExp(escaped, "gi");
		if (re.test(next)) {
			next = next.replace(re, "[name removed]");
			redactions.push("name");
		}
	}
	next = next.replace(LABELED_NAME, (_all, name) => {
		redactions.push("name");
		return _all.replace(name, "[name removed]");
	});
	return {
		text: next.replace(/[ \t]{2,}/g, " ").trim(),
		redactions
	};
}
function scrubPii(value, { knownNames = [] } = {}) {
	if (typeof value === "string") return scrubString(value, knownNames);
	if (Array.isArray(value)) {
		const redactions = [];
		const items = value.map((item) => {
			const scrubbed = scrubPii(item, { knownNames });
			redactions.push(...scrubbed.redactions);
			return scrubbed.value ?? scrubbed.text;
		});
		return {
			value: items,
			text: JSON.stringify(items),
			redactions
		};
	}
	if (value && typeof value === "object") {
		const redactions = [];
		const out = {};
		for (const [key, item] of Object.entries(value)) {
			if (PII_KEYS.has(key.toLowerCase().replace(/[^a-z]/g, ""))) {
				redactions.push(key);
				continue;
			}
			const scrubbed = scrubPii(item, { knownNames });
			redactions.push(...scrubbed.redactions);
			out[key] = typeof item === "string" ? scrubbed.text : scrubbed.value;
		}
		return {
			value: out,
			text: JSON.stringify(out),
			redactions
		};
	}
	return {
		value,
		text: String(value ?? ""),
		redactions: []
	};
}
function containsSecret(text, secrets) {
	const hay = String(text).toLowerCase();
	return secrets.filter(Boolean).filter((secret) => hay.includes(String(secret).toLowerCase()));
}
/**
* Prepare a one-hop peer request. Clinical questions are refused and not sent.
* Names, +251 phones, and hospital IDs are stripped before the payload exists.
*/
function preparePeerCall$1({ request, profile = {}, peer = {} } = {}) {
	const clinical = refuseClinicalAdvice(request);
	if (clinical.refused) return {
		ok: false,
		sent: false,
		refused: true,
		language: clinical.language,
		message: clinical.message,
		payload: null,
		redactions: []
	};
	const knownNames = [
		profile.name,
		profile.caregiver,
		...profile.names || []
	].filter(Boolean);
	const secrets = [
		...knownNames,
		profile.phone,
		profile.hospitalId,
		...profile.phones || [],
		...profile.hospitalIds || []
	].filter(Boolean);
	const scrubbed = scrubPii(String(request || ""), { knownNames });
	if (containsSecret(scrubbed.text, secrets).length) return {
		ok: false,
		sent: false,
		refused: true,
		language: clinical.language,
		message: REFUSALS$1[clinical.language] || REFUSALS$1.en,
		reason: "pii-remained",
		payload: null,
		redactions: scrubbed.redactions
	};
	const payload = {
		request: scrubbed.text.slice(0, 140),
		fullRequest: scrubbed.text,
		peerOrigin: peer.origin || "https://ethio-rhd-reference.vercel.app",
		peerNetwork: peer.network || "ethio_rhd_reference"
	};
	if (containsSecret(JSON.stringify(payload), secrets).length) throw new Error("Peer payload still held personal fields.");
	return {
		ok: true,
		sent: false,
		refused: false,
		language: clinical.language,
		message: "",
		payload,
		redactions: [...new Set(scrubbed.redactions)]
	};
}
var FOODS$1 = [
	{
		id: "gomen",
		names: {
			en: "Gomen (collard greens)",
			am: "ጎመን",
			om: "Raafuu"
		},
		vitaminK: "high",
		portion: {
			en: "A usual side, not a huge extra heap",
			am: "የተለመደ ጎን ምግብ",
			om: "Cinaacha beekamaa"
		},
		notes: {
			en: "Leafy gomen is rich in vitamin K. On warfarin, keep the portion you already eat steady from week to week. Do not drop it suddenly.",
			am: "ጎመን ቫይታሚን ኬ ከፍተኛ ነው። ዋርፋሪን የሚወስዱ ከሆነ በየሳምንቱ የሚበሉትን መጠን አይቀይሩ። በድንገት አያቁሙ።",
			om: "Raafuu vitaaminii K baay'ee qaba. Warfaarin yoo fudhattan hamma torban torban nyaattan jijjiiruu hin qabdan."
		}
	},
	{
		id: "tikil-gomen",
		names: {
			en: "Tikil gomen (cabbage)",
			am: "ጥቅል ጎመን",
			om: "Raafuu kaabejii"
		},
		vitaminK: "high",
		portion: {
			en: "Cooked cabbage side",
			am: "የተቀቀለ ጥቅል ጎመን",
			om: "Kaabejii bilcheessaa"
		},
		notes: {
			en: "Cabbage is another high vitamin K vegetable. A steady weekly habit is safer than large on-and-off plates.",
			am: "ጥቅል ጎመንም ቫይታሚን ኬ ከፍተኛ ነው። በየሳምንቱ ተመሳሳይ ልማድ ከአንዴ ብዙ ከመብላት ይሻላል።",
			om: "Kaabejiin vitaaminii K ol'aanaa qaba. Torban torban walfakkaataan wayya."
		}
	},
	{
		id: "teff-injera",
		names: {
			en: "Teff injera",
			am: "የጤፍ እንጀራ",
			om: "Buddeena xaafii"
		},
		vitaminK: "moderate",
		portion: {
			en: "Daily injera, as the household usually serves it",
			am: "የዕለት እንጀራ",
			om: "Buddeena guyyaa"
		},
		notes: {
			en: "Injera is the daily staple. Vitamin K is not as high as in gomen, but because people eat it every day, keep the amount familiar rather than doubling it for a few days.",
			am: "እንጀራ የዕለት ምግብ ነው። ከጎመን ያነሰ ቫይታሚን ኬ ቢኖረውም በየቀኑ ስለሚበላ መጠኑን አትጨምሩ።",
			om: "Buddeenni nyaata guyyaati. Hamma beekamaa ta'e nyaadhaa."
		}
	},
	{
		id: "shiro",
		names: {
			en: "Shiro (chickpea stew)",
			am: "ሽሮ",
			om: "Shiroo"
		},
		vitaminK: "low",
		portion: {
			en: "A usual bowl with injera",
			am: "ከእንጀራ ጋር የተለመደ ሳህን",
			om: "Saanii beekamaa"
		},
		notes: {
			en: "Chickpea shiro is a lower vitamin K stew. It is not a reason to avoid the greens served beside it.",
			am: "የሽምብራ ሽሮ ቫይታሚን ኬ ዝቅተኛ ነው። ከጎኑ ያለውን ጎመን ለማስወገድ ምክንያት አይደለም።",
			om: "Shiroon vitaaminii K gadaanaa qaba. Raafuu cinaatti dhiisuu hin barbaachisu."
		}
	},
	{
		id: "misir",
		names: {
			en: "Misir wot (lentil stew)",
			am: "ምስር ወጥ",
			om: "Ittoo misiraa"
		},
		vitaminK: "low",
		portion: {
			en: "A usual bowl",
			am: "የተለመደ ሳህን",
			om: "Saanii beekamaa"
		},
		notes: {
			en: "Lentil stew is a lower vitamin K dish. The greens in a beyaynetu platter change the picture more than the lentils do.",
			am: "የምስር ወጥ ቫይታሚን ኬ ዝቅተኛ ነው። በበየአይነቱ ውስጥ ያለው አትክልት የበለጠ ይለውጣል።",
			om: "Ittoon misiraa vitaaminii K gadaanaa qaba."
		}
	},
	{
		id: "karia",
		names: {
			en: "Green chili (karia)",
			am: "አረንጓዴ ቃሪያ",
			om: "Qaaraa magariisa"
		},
		vitaminK: "moderate",
		portion: {
			en: "A few chilies with a meal, not a large bunch",
			am: "ከምግብ ጋር ጥቂት ቃሪያ",
			om: "Qaaraa muraasa"
		},
		notes: {
			en: "A few green chilies add some vitamin K. A sudden large bunch is a bigger change than the usual two or three.",
			am: "ጥቂት አረንጓዴ ቃሪያ ትንሽ ቫይታሚን ኬ ይጨምራል። ብዙ በድንገት መጨመር ለውጥ ነው።",
			om: "Qaaraan muraasni vitaaminii K xiqqoo dabala."
		}
	},
	{
		id: "selata",
		names: {
			en: "Selata (green salad)",
			am: "ሰላጣ",
			om: "Salaaxaa"
		},
		vitaminK: "variable",
		portion: {
			en: "Depends on how many leaves are in the bowl",
			am: "በቅጠል ብዛት ይለያያል",
			om: "Baala irratti hundaa'a"
		},
		notes: {
			en: "Lettuce and other leaves drive the vitamin K. Tomato and onion add much less. Keep the leafy part of the salad about the same.",
			am: "የሰላጣ ቅጠል ቫይታሚን ኬን ይወስናል። ቲማቲምና ሽንኩርት ያነሰ ነው።",
			om: "Baalli salaaxaa vitaaminii K murteessa."
		}
	},
	{
		id: "beyaynetu",
		names: {
			en: "Beyaynetu (fasting platter)",
			am: "በየአይነቱ",
			om: "Baayaayinatii"
		},
		vitaminK: "variable",
		portion: {
			en: "One platter, noticing which greens are on it",
			am: "አንድ በየአይነቱ",
			om: "Baayaayinatii tokko"
		},
		notes: {
			en: "A beyaynetu platter mixes shiro, lentils, cabbage, and sometimes gomen. The greens, not the chickpeas, are the vitamin K change to notice.",
			am: "በየአይነቱ ሽሮ፣ ምስርና ጎመን ይቀላቅላል። ለውጡ በጎመን በኩል ነው።",
			om: "Baayaayinatiin raafuu wajjin makama. Jijjiiramni raafuu irraa dhufa."
		}
	},
	{
		id: "buna",
		names: {
			en: "Buna (coffee)",
			am: "ቡና",
			om: "Buna"
		},
		vitaminK: "low",
		portion: {
			en: "A coffee ceremony serving",
			am: "የቡና ሥነ ሥርዓት",
			om: "Sirna bunaa"
		},
		notes: {
			en: "Coffee itself is not a meaningful vitamin K source. This note is not about caffeine, blood pressure, or a safe number of cups.",
			am: "ቡና ራሱ ትልቅ የቫይታሚን ኬ ምንጭ አይደለም። ይህ ስለ ካፌይን ወይም ስለ ደም ግፊት አይደለም።",
			om: "Bunni mataan isaa madda vitaaminii K guddaa miti."
		}
	}
];
function listFoods$1(lang = "en") {
	return FOODS$1.map((food) => ({
		id: food.id,
		name: food.names[lang] || food.names.en,
		vitaminK: food.vitaminK,
		portion: food.portion[lang] || food.portion.en,
		note: food.notes[lang] || food.notes.en
	}));
}
function lookupFoods$2(query, lang = "en") {
	const needle = String(query || "").trim().toLowerCase();
	const rows = listFoods$1(lang);
	if (!needle) return rows;
	return FOODS$1.filter((food) => {
		return [
			food.id,
			food.vitaminK,
			...Object.values(food.names),
			...Object.values(food.notes)
		].join(" ").toLowerCase().includes(needle);
	}).map((food) => rows.find((row) => row.id === food.id));
}
var ETHIOPIAN_MONTHS = [
	{
		index: 1,
		en: "Meskerem",
		am: "መስከረም",
		om: "Meskerem",
		days: 30
	},
	{
		index: 2,
		en: "Tikimt",
		am: "ጥቅምት",
		om: "Tikimt",
		days: 30
	},
	{
		index: 3,
		en: "Hidar",
		am: "ኅዳር",
		om: "Hidar",
		days: 30
	},
	{
		index: 4,
		en: "Tahsas",
		am: "ታኅሣሥ",
		om: "Tahsas",
		days: 30
	},
	{
		index: 5,
		en: "Tir",
		am: "ጥር",
		om: "Tir",
		days: 30
	},
	{
		index: 6,
		en: "Yekatit",
		am: "የካቲት",
		om: "Yekatit",
		days: 30
	},
	{
		index: 7,
		en: "Megabit",
		am: "መጋቢት",
		om: "Megabit",
		days: 30
	},
	{
		index: 8,
		en: "Miazia",
		am: "ሚያዝያ",
		om: "Miazia",
		days: 30
	},
	{
		index: 9,
		en: "Ginbot",
		am: "ግንቦት",
		om: "Ginbot",
		days: 30
	},
	{
		index: 10,
		en: "Sene",
		am: "ሰኔ",
		om: "Sene",
		days: 30
	},
	{
		index: 11,
		en: "Hamle",
		am: "ሐምሌ",
		om: "Hamle",
		days: 30
	},
	{
		index: 12,
		en: "Nehase",
		am: "ነሐሴ",
		om: "Nehase",
		days: 30
	},
	{
		index: 13,
		en: "Pagume",
		am: "ጳጉሜ",
		om: "Pagume",
		days: 5
	}
];
var MONTH_BY_EN = new Map(ETHIOPIAN_MONTHS.map((month) => [month.en.toLowerCase(), month]));
var ETHIOPIAN_EPOCH_JDN = 1724221;
function isGregorianLeap(year) {
	return year % 4 === 0 && year % 100 !== 0 || year % 400 === 0;
}
function isEthiopianLeap(year) {
	return year % 4 === 3;
}
function daysInGregorianMonth(year, month) {
	return [
		0,
		31,
		isGregorianLeap(year) ? 29 : 28,
		31,
		30,
		31,
		30,
		31,
		31,
		30,
		31,
		30,
		31
	][month];
}
function daysInEthiopianMonth(year, month) {
	if (month < 1 || month > 13) throw new Error(`Ethiopian month ${month} is out of range.`);
	if (month === 13) return isEthiopianLeap(year) ? 6 : 5;
	return 30;
}
function gregorianToJdn(year, month, day) {
	const a = Math.floor((14 - month) / 12);
	const y = year + 4800 - a;
	const m = month + 12 * a - 3;
	return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}
function jdnToGregorian(jdn) {
	const a = jdn + 32044;
	const b = Math.floor((4 * a + 3) / 146097);
	const c = a - Math.floor(146097 * b / 4);
	const d = Math.floor((4 * c + 3) / 1461);
	const e = c - Math.floor(1461 * d / 4);
	const m = Math.floor((5 * e + 2) / 153);
	const day = e - Math.floor((153 * m + 2) / 5) + 1;
	const month = m + 3 - 12 * Math.floor(m / 10);
	return {
		year: 100 * b + d - 4800 + Math.floor(m / 10),
		month,
		day
	};
}
function daysBeforeEthiopianYear(year) {
	const y = year - 1;
	return y * 365 + Math.floor((y + 1) / 4);
}
function ethiopianToJdn(year, month, day) {
	const maxDay = daysInEthiopianMonth(year, month);
	if (day < 1 || day > maxDay) throw new Error(`Ethiopian date ${year}-${month}-${day} is not a real day.`);
	return ETHIOPIAN_EPOCH_JDN + daysBeforeEthiopianYear(year) + (month - 1) * 30 + (day - 1);
}
function jdnToEthiopian(jdn) {
	const offset = jdn - ETHIOPIAN_EPOCH_JDN;
	if (offset < 0) throw new Error("Date is before the Ethiopian epoch used here.");
	let year = Math.floor(offset / 365.25) + 1;
	while (daysBeforeEthiopianYear(year + 1) <= offset) year += 1;
	while (daysBeforeEthiopianYear(year) > offset) year -= 1;
	const dayOfYear = offset - daysBeforeEthiopianYear(year);
	const month = Math.floor(dayOfYear / 30) + 1;
	const day = dayOfYear % 30 + 1;
	if (month > 13 || day > daysInEthiopianMonth(year, month)) throw new Error("Could not convert JDN to an Ethiopian date.");
	return {
		year,
		month,
		day
	};
}
function parseIsoDate(iso) {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
	if (!match) throw new Error(`Expected a Gregorian date as YYYY-MM-DD, got "${iso}".`);
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	if (month < 1 || month > 12 || day < 1 || day > daysInGregorianMonth(year, month)) throw new Error(`Gregorian date ${iso} is not a real day.`);
	return {
		year,
		month,
		day
	};
}
function formatIsoDate(parts) {
	const month = String(parts.month).padStart(2, "0");
	const day = String(parts.day).padStart(2, "0");
	return `${parts.year}-${month}-${day}`;
}
function gregorianToEthiopian$1(iso) {
	const g = typeof iso === "string" ? parseIsoDate(iso) : iso;
	return formatEthiopian(jdnToEthiopian(gregorianToJdn(g.year, g.month, g.day)));
}
function ethiopianToGregorian(eth) {
	const parts = normalizeEthiopian(eth);
	const g = jdnToGregorian(ethiopianToJdn(parts.year, parts.month, parts.day));
	return {
		...g,
		iso: formatIsoDate(g)
	};
}
function normalizeEthiopian(value) {
	if (typeof value === "string") {
		const named = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{3,4})$/.exec(value.trim());
		if (named) {
			const month = MONTH_BY_EN.get(named[2].toLowerCase());
			if (!month) throw new Error(`Unknown Ethiopian month "${named[2]}".`);
			return {
				year: Number(named[3]),
				month: month.index,
				day: Number(named[1])
			};
		}
		const numeric = /^(\d{3,4})-(\d{1,2})-(\d{1,2})$/.exec(value.trim());
		if (numeric) return {
			year: Number(numeric[1]),
			month: Number(numeric[2]),
			day: Number(numeric[3])
		};
		throw new Error(`Expected an Ethiopian date like "2 Tahsas 2019" or "2019-04-02", got "${value}".`);
	}
	return {
		year: Number(value.year),
		month: Number(value.month),
		day: Number(value.day)
	};
}
function formatEthiopian(parts, lang = "en") {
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
		isoLike: `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`
	};
}
function addDays(iso, days) {
	const g = parseIsoDate(iso);
	return formatIsoDate(jdnToGregorian(gregorianToJdn(g.year, g.month, g.day) + days));
}
function diffDays(fromIso, toIso) {
	const a = parseIsoDate(fromIso);
	const b = parseIsoDate(toIso);
	return gregorianToJdn(b.year, b.month, b.day) - gregorianToJdn(a.year, a.month, a.day);
}
var BPG_INTERVAL_DAYS = 28;
/**
* Next benzathine penicillin G date, 28 days after the last injection.
* Status is overdue, due, or upcoming relative to asOf (default: the last date's own next date is still computed).
*/
function nextBpgDue$1(lastInjectionIso, asOfIso = lastInjectionIso, intervalDays = BPG_INTERVAL_DAYS) {
	if (!Number.isInteger(intervalDays) || intervalDays < 1 || intervalDays > 56) throw new Error("intervalDays must be an integer from 1 to 56.");
	const last = formatIsoDate(parseIsoDate(lastInjectionIso));
	const asOf = formatIsoDate(parseIsoDate(asOfIso));
	const nextDue = addDays(last, intervalDays);
	const daysUntil = diffDays(asOf, nextDue);
	let status = "upcoming";
	if (daysUntil === 0) status = "due";
	else if (daysUntil < 0) status = "overdue";
	const eth = gregorianToEthiopian$1(nextDue);
	return {
		lastInjection: last,
		nextDue,
		intervalDays,
		asOf,
		daysUntil,
		status,
		nextDueEthiopian: eth
	};
}
var FOODS = [
	{
		id: "gomen",
		names: {
			en: "Gomen (collard greens)",
			am: "ጎመን",
			om: "Raafuu"
		},
		vitaminK: "high",
		portion: {
			en: "A usual side, not a huge extra heap",
			am: "የተለመደ ጎን ምግብ",
			om: "Cinaacha beekamaa"
		},
		notes: {
			en: "Leafy gomen is rich in vitamin K. On warfarin, keep the portion you already eat steady from week to week. Do not drop it suddenly.",
			am: "ጎመን ቫይታሚን ኬ ከፍተኛ ነው። ዋርፋሪን የሚወስዱ ከሆነ በየሳምንቱ የሚበሉትን መጠን አይቀይሩ። በድንገት አያቁሙ።",
			om: "Raafuu vitaaminii K baay'ee qaba. Warfaarin yoo fudhattan hamma torban torban nyaattan jijjiiruu hin qabdan."
		}
	},
	{
		id: "tikil-gomen",
		names: {
			en: "Tikil gomen (cabbage)",
			am: "ጥቅል ጎመን",
			om: "Raafuu kaabejii"
		},
		vitaminK: "high",
		portion: {
			en: "Cooked cabbage side",
			am: "የተቀቀለ ጥቅል ጎመን",
			om: "Kaabejii bilcheessaa"
		},
		notes: {
			en: "Cabbage is another high vitamin K vegetable. A steady weekly habit is safer than large on-and-off plates.",
			am: "ጥቅል ጎመንም ቫይታሚን ኬ ከፍተኛ ነው። በየሳምንቱ ተመሳሳይ ልማድ ከአንዴ ብዙ ከመብላት ይሻላል።",
			om: "Kaabejiin vitaaminii K ol'aanaa qaba. Torban torban walfakkaataan wayya."
		}
	},
	{
		id: "teff-injera",
		names: {
			en: "Teff injera",
			am: "የጤፍ እንጀራ",
			om: "Buddeena xaafii"
		},
		vitaminK: "moderate",
		portion: {
			en: "Daily injera, as the household usually serves it",
			am: "የዕለት እንጀራ",
			om: "Buddeena guyyaa"
		},
		notes: {
			en: "Injera is the daily staple. Vitamin K is not as high as in gomen, but because people eat it every day, keep the amount familiar rather than doubling it for a few days.",
			am: "እንጀራ የዕለት ምግብ ነው። ከጎመን ያነሰ ቫይታሚን ኬ ቢኖረውም በየቀኑ ስለሚበላ መጠኑን አትጨምሩ።",
			om: "Buddeenni nyaata guyyaati. Hamma beekamaa ta'e nyaadhaa."
		}
	},
	{
		id: "shiro",
		names: {
			en: "Shiro (chickpea stew)",
			am: "ሽሮ",
			om: "Shiroo"
		},
		vitaminK: "low",
		portion: {
			en: "A usual bowl with injera",
			am: "ከእንጀራ ጋር የተለመደ ሳህን",
			om: "Saanii beekamaa"
		},
		notes: {
			en: "Chickpea shiro is a lower vitamin K stew. It is not a reason to avoid the greens served beside it.",
			am: "የሽምብራ ሽሮ ቫይታሚን ኬ ዝቅተኛ ነው። ከጎኑ ያለውን ጎመን ለማስወገድ ምክንያት አይደለም።",
			om: "Shiroon vitaaminii K gadaanaa qaba. Raafuu cinaatti dhiisuu hin barbaachisu."
		}
	},
	{
		id: "misir",
		names: {
			en: "Misir wot (lentil stew)",
			am: "ምስር ወጥ",
			om: "Ittoo misiraa"
		},
		vitaminK: "low",
		portion: {
			en: "A usual bowl",
			am: "የተለመደ ሳህን",
			om: "Saanii beekamaa"
		},
		notes: {
			en: "Lentil stew is a lower vitamin K dish. The greens in a beyaynetu platter change the picture more than the lentils do.",
			am: "የምስር ወጥ ቫይታሚን ኬ ዝቅተኛ ነው። በበየአይነቱ ውስጥ ያለው አትክልት የበለጠ ይለውጣል።",
			om: "Ittoon misiraa vitaaminii K gadaanaa qaba."
		}
	},
	{
		id: "karia",
		names: {
			en: "Green chili (karia)",
			am: "አረንጓዴ ቃሪያ",
			om: "Qaaraa magariisa"
		},
		vitaminK: "moderate",
		portion: {
			en: "A few chilies with a meal, not a large bunch",
			am: "ከምግብ ጋር ጥቂት ቃሪያ",
			om: "Qaaraa muraasa"
		},
		notes: {
			en: "A few green chilies add some vitamin K. A sudden large bunch is a bigger change than the usual two or three.",
			am: "ጥቂት አረንጓዴ ቃሪያ ትንሽ ቫይታሚን ኬ ይጨምራል። ብዙ በድንገት መጨመር ለውጥ ነው።",
			om: "Qaaraan muraasni vitaaminii K xiqqoo dabala."
		}
	},
	{
		id: "selata",
		names: {
			en: "Selata (green salad)",
			am: "ሰላጣ",
			om: "Salaaxaa"
		},
		vitaminK: "variable",
		portion: {
			en: "Depends on how many leaves are in the bowl",
			am: "በቅጠል ብዛት ይለያያል",
			om: "Baala irratti hundaa'a"
		},
		notes: {
			en: "Lettuce and other leaves drive the vitamin K. Tomato and onion add much less. Keep the leafy part of the salad about the same.",
			am: "የሰላጣ ቅጠል ቫይታሚን ኬን ይወስናል። ቲማቲምና ሽንኩርት ያነሰ ነው።",
			om: "Baalli salaaxaa vitaaminii K murteessa."
		}
	},
	{
		id: "beyaynetu",
		names: {
			en: "Beyaynetu (fasting platter)",
			am: "በየአይነቱ",
			om: "Baayaayinatii"
		},
		vitaminK: "variable",
		portion: {
			en: "One platter, noticing which greens are on it",
			am: "አንድ በየአይነቱ",
			om: "Baayaayinatii tokko"
		},
		notes: {
			en: "A beyaynetu platter mixes shiro, lentils, cabbage, and sometimes gomen. The greens, not the chickpeas, are the vitamin K change to notice.",
			am: "በየአይነቱ ሽሮ፣ ምስርና ጎመን ይቀላቅላል። ለውጡ በጎመን በኩል ነው።",
			om: "Baayaayinatiin raafuu wajjin makama. Jijjiiramni raafuu irraa dhufa."
		}
	},
	{
		id: "buna",
		names: {
			en: "Buna (coffee)",
			am: "ቡና",
			om: "Buna"
		},
		vitaminK: "low",
		portion: {
			en: "A coffee ceremony serving",
			am: "የቡና ሥነ ሥርዓት",
			om: "Sirna bunaa"
		},
		notes: {
			en: "Coffee itself is not a meaningful vitamin K source. This note is not about caffeine, blood pressure, or a safe number of cups.",
			am: "ቡና ራሱ ትልቅ የቫይታሚን ኬ ምንጭ አይደለም። ይህ ስለ ካፌይን ወይም ስለ ደም ግፊት አይደለም።",
			om: "Bunni mataan isaa madda vitaaminii K guddaa miti."
		}
	}
];
function listFoods(lang = "en") {
	return FOODS.map((food) => ({
		id: food.id,
		name: food.names[lang] || food.names.en,
		vitaminK: food.vitaminK,
		portion: food.portion[lang] || food.portion.en,
		note: food.notes[lang] || food.notes.en
	}));
}
function lookupFoods$1(query, lang = "en") {
	const needle = String(query || "").trim().toLowerCase();
	const rows = listFoods(lang);
	if (!needle) return rows;
	return FOODS.filter((food) => {
		return [
			food.id,
			food.vitaminK,
			...Object.values(food.names),
			...Object.values(food.notes)
		].join(" ").toLowerCase().includes(needle);
	}).map((food) => rows.find((row) => row.id === food.id));
}
var CENTERS = [
	{
		id: "cce",
		names: {
			en: "Cardiac Center Ethiopia",
			am: "የኢትዮጵያ የልብ ማዕከል",
			om: "Giddugala Onnee Itoophiyaa"
		},
		city: {
			en: "Addis Ababa",
			am: "አዲስ አበባ",
			om: "Finfinnee"
		},
		focus: "Pediatric and adult cardiac follow-up, including rheumatic heart disease"
	},
	{
		id: "tash",
		names: {
			en: "Tikur Anbessa Specialized Hospital",
			am: "ጥቁር አንበሳ ስፔሻላይዝድ ሆስፒታል",
			om: "Hospitaala Addaa Tikur Anbessa"
		},
		city: {
			en: "Addis Ababa",
			am: "አዲስ አበባ",
			om: "Finfinnee"
		},
		focus: "National teaching hospital with cardiac follow-up"
	},
	{
		id: "tibebe-ghion",
		names: {
			en: "Tibebe Ghion Specialized Hospital",
			am: "ጥበብ ግሆን ስፔሻላይዝድ ሆስፒታል",
			om: "Hospitaala Addaa Tibebe Ghion"
		},
		city: {
			en: "Bahir Dar",
			am: "ባሕር ዳር",
			om: "Baahir Daar"
		},
		focus: "Teaching hospital cardiac and chronic care follow-up"
	},
	{
		id: "felege-hiwot",
		names: {
			en: "Felege Hiwot Specialized Hospital",
			am: "ፈለገ ሕይወት ስፔሻላይዝድ ሆስፒታል",
			om: "Hospitaala Addaa Felege Hiwot"
		},
		city: {
			en: "Bahir Dar",
			am: "ባሕር ዳር",
			om: "Baahir Daar"
		},
		focus: "Regional referral hospital with medical follow-up"
	},
	{
		id: "uog",
		names: {
			en: "University of Gondar Hospital",
			am: "የጎንዳር ዩኒቨርሲቲ ሆስፒታል",
			om: "Hospitaala Yuunivarsiitii Gondar"
		},
		city: {
			en: "Gondar",
			am: "ጎንዳር",
			om: "Gondar"
		},
		focus: "University hospital cardiac and rheumatic follow-up"
	}
];
function convertCalendar$1(args = {}) {
	const lang = args.lang || "en";
	if (args.gregorian) {
		const eth = gregorianToEthiopian$1(args.gregorian);
		return {
			ok: true,
			direction: "gregorian-to-ethiopian",
			gregorian: args.gregorian,
			ethiopian: eth,
			label: eth.label
		};
	}
	if (args.ethiopian) {
		const g = ethiopianToGregorian(args.ethiopian);
		const eth = gregorianToEthiopian$1(g.iso);
		return {
			ok: true,
			direction: "ethiopian-to-gregorian",
			gregorian: g.iso,
			ethiopian: {
				...eth,
				lang
			},
			label: eth.label
		};
	}
	return {
		ok: false,
		reason: "Pass gregorian as YYYY-MM-DD or ethiopian as '2 Tahsas 2019'."
	};
}
function bpgNextDue$1(args = {}) {
	if (!args.lastInjection) return {
		ok: false,
		reason: "Pass lastInjection as YYYY-MM-DD."
	};
	try {
		return {
			ok: true,
			...nextBpgDue$1(args.lastInjection, args.asOf || args.lastInjection, args.intervalDays || 28)
		};
	} catch (error) {
		return {
			ok: false,
			reason: error.message
		};
	}
}
function vitaminKFoods$1(args = {}) {
	const lang = [
		"en",
		"am",
		"om"
	].includes(args.lang) ? args.lang : "en";
	return {
		ok: true,
		lang,
		disclaimer: "Educational only. Keep vitamin K intake steady. This is not a dose or a diet order.",
		foods: lookupFoods$1(args.query || "", lang)
	};
}
function listCardiacCenters$1(args = {}) {
	const lang = [
		"en",
		"am",
		"om"
	].includes(args.lang) ? args.lang : "en";
	const city = String(args.city || "").trim().toLowerCase();
	return {
		ok: true,
		lang,
		note: "Public directory for orientation. Confirm the clinic and the appointment with the hospital. No phone numbers are invented here.",
		centers: CENTERS.filter((center) => {
			if (!city) return true;
			return Object.values(center.city).join(" ").toLowerCase().includes(city) || center.id.includes(city);
		}).map((center) => ({
			id: center.id,
			name: center.names[lang] || center.names.en,
			city: center.city[lang] || center.city.en,
			focus: center.focus,
			confirmBeforeTravel: true
		}))
	};
}
var REFUSALS = REFUSALS$1;
function nextBpgDue(last, asOf) {
	return nextBpgDue$2(last, asOf, 28);
}
function gregorianToEthiopian(iso) {
	return gregorianToEthiopian$2(iso);
}
function summarizeAdherence(input) {
	return summarizeAdherence$1(input);
}
function preparePeerCall(input) {
	return preparePeerCall$1(input);
}
function lookupFoods(query, lang) {
	return lookupFoods$2(query, lang);
}
function convertCalendar(input) {
	return convertCalendar$1(input);
}
function bpgNextDue(input) {
	return bpgNextDue$1(input);
}
function vitaminKFoods(input) {
	return vitaminKFoods$1(input);
}
function listCardiacCenters(input) {
	return listCardiacCenters$1(input);
}
//#endregion
export { listCardiacCenters as a, preparePeerCall as c, gregorianToEthiopian as i, summarizeAdherence as l, bpgNextDue as n, lookupFoods as o, convertCalendar as r, nextBpgDue as s, REFUSALS as t, vitaminKFoods as u };
