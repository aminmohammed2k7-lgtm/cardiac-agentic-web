// @ts-nocheck
import { ethiopianToGregorian, gregorianToEthiopian, nextBpgDue } from "./vendor/core-tools/ethiopian-calendar.mjs";
import { lookupFoods } from "./vendor/core-tools/vitk-ethiopia.mjs";

export const CENTERS = [
  {
    id: "cce",
    names: { en: "Cardiac Center Ethiopia", am: "የኢትዮጵያ የልብ ማዕከል", om: "Giddugala Onnee Itoophiyaa" },
    city: { en: "Addis Ababa", am: "አዲስ አበባ", om: "Finfinnee" },
    focus: {
      en: "Pediatric and adult cardiac follow-up, including rheumatic heart disease",
      am: "የሕፃናትና የጎልማሶች የልብ ክትትል፣ የሩማቲክ የልብ በሽታን ጨምሮ",
      om: "Hordoffii onnee daa'immanii fi ga'eessotaa, dhukkuba onnee ruumaatikii dabalatee",
    },
  },
  {
    id: "tash",
    names: { en: "Tikur Anbessa Specialized Hospital", am: "ጥቁር አንበሳ ስፔሻላይዝድ ሆስፒታል", om: "Hospitaala Addaa Tikur Anbessa" },
    city: { en: "Addis Ababa", am: "አዲስ አበባ", om: "Finfinnee" },
    focus: {
      en: "National teaching hospital with cardiac follow-up",
      am: "ብሔራዊ የማስተማር ሆስፒታል ከልብ ክትትል ጋር",
      om: "Hospitaala barnootaa biyyaalessaa kan hordoffii onnee qabu",
    },
  },
  {
    id: "tibebe-ghion",
    names: { en: "Tibebe Ghion Specialized Hospital", am: "ጥበበ ጊዮን ስፔሻላይዝድ ሆስፒታል", om: "Hospitaala Addaa Tibebe Ghion" },
    city: { en: "Bahir Dar", am: "ባሕር ዳር", om: "Baahir Daar" },
    focus: {
      en: "Teaching hospital cardiac and chronic care follow-up",
      am: "የማስተማር ሆስፒታል የልብና የዘላቂ ሕመም ክትትል",
      om: "Hordoffii onnee fi yaalaa yeroo dheeraa hospitaala barnootaa",
    },
  },
  {
    id: "felege-hiwot",
    names: { en: "Felege Hiwot Specialized Hospital", am: "ፈለገ ሕይወት ስፔሻላይዝድ ሆስፒታል", om: "Hospitaala Addaa Felege Hiwot" },
    city: { en: "Bahir Dar", am: "ባሕር ዳር", om: "Baahir Daar" },
    focus: {
      en: "Regional referral hospital with medical follow-up",
      am: "የክልል ሪፈራል ሆስፒታል ከሕክምና ክትትል ጋር",
      om: "Hospitaala ergaa naannoo kan hordoffii yaalaa qabu",
    },
  },
  {
    id: "uog",
    names: { en: "University of Gondar Hospital", am: "የጎንዳር ዩኒቨርሲቲ ሆስፒታል", om: "Hospitaala Yuunivarsiitii Gondar" },
    city: { en: "Gondar", am: "ጎንዳር", om: "Gondar" },
    focus: {
      en: "University hospital cardiac and rheumatic follow-up",
      am: "የዩኒቨርሲቲ ሆስፒታል የልብና የሩማቲክ ክትትል",
      om: "Hordoffii onnee fi ruumaatikii hospitaala yuunivarsiitii",
    },
  },
];

function chosenLang(lang) {
  return ["en", "am", "om"].includes(lang) ? lang : "en";
}

export function convertCalendar(args = {}) {
  const code = chosenLang(args.lang);
  if (args.gregorian) {
    const eth = gregorianToEthiopian(args.gregorian, code);
    return { ok: true, direction: "gregorian-to-ethiopian", gregorian: args.gregorian, ethiopian: eth, label: eth.label, lang: code };
  }
  if (args.ethiopian) {
    const g = ethiopianToGregorian(args.ethiopian);
    const eth = gregorianToEthiopian(g.iso, code);
    return { ok: true, direction: "ethiopian-to-gregorian", gregorian: g.iso, ethiopian: eth, label: eth.label, lang: code };
  }
  return { ok: false, reason: "Pass gregorian as YYYY-MM-DD or ethiopian as '2 Tahsas 2019'." };
}

export function bpgNextDue(args = {}) {
  if (!args.lastInjection) return { ok: false, reason: "Pass lastInjection as YYYY-MM-DD." };
  try {
    const code = chosenLang(args.lang);
    const result = nextBpgDue(args.lastInjection, args.asOf || args.lastInjection, args.intervalDays || 28);
    return { ok: true, ...result, nextDueEthiopian: gregorianToEthiopian(result.nextDue, code), lang: code };
  } catch (error) {
    return { ok: false, reason: error.message };
  }
}

export function vitaminKFoods(args = {}) {
  const lang = ["en", "am", "om"].includes(args.lang) ? args.lang : "en";
  return {
    ok: true,
    lang,
    disclaimer: "Educational only. Keep vitamin K intake steady. This is not a dose or a diet order.",
    foods: lookupFoods(args.query || "", lang),
  };
}

export function listCardiacCenters(args = {}) {
  const lang = ["en", "am", "om"].includes(args.lang) ? args.lang : "en";
  const city = String(args.city || "").trim().toLowerCase();
  const centers = CENTERS.filter((center) => {
    if (!city) return true;
    return Object.values(center.city).join(" ").toLowerCase().includes(city) || center.id.includes(city);
  }).map((center) => ({
    id: center.id,
    name: center.names[lang] || center.names.en,
    city: center.city[lang] || center.city.en,
    focus: center.focus[lang] || center.focus.en,
    confirmBeforeTravel: true,
  }));
  return {
    ok: true,
    lang,
    note: "Public directory for orientation. Confirm the clinic and the appointment with the hospital. No phone numbers are invented here.",
    centers,
  };
}
