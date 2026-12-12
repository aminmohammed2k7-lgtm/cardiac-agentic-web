// @ts-nocheck
// Educational, trilingual notes on vitamin K in Ethiopian staple foods.
// Consistency matters for people taking warfarin. This is not a dose, a ban,
// or a meal plan. Strings in Amharic and Afaan Oromo are drafts for review
// by a native speaker and a clinician.

export const VITAMIN_K_BANDS = ["low", "moderate", "high", "variable"];

export const FOODS = [
  {
    id: "gomen",
    names: { en: "Gomen (collard greens)", am: "ጎመን", om: "Raafuu" },
    vitaminK: "high",
    portion: { en: "A usual side, not a huge extra heap", am: "የተለመደ ጎን ምግብ", om: "Cinaacha beekamaa" },
    notes: {
      en: "Leafy gomen is rich in vitamin K. On warfarin, keep the portion you already eat steady from week to week. Do not drop it suddenly.",
      am: "ጎመን ቫይታሚን ኬ ከፍተኛ ነው። ዋርፋሪን የሚወስዱ ከሆነ በየሳምንቱ የሚበሉትን መጠን አይቀይሩ። በድንገት አያቁሙ።",
      om: "Raafuu vitaaminii K baay'ee qaba. Warfaarin yoo fudhattan hamma torban torban nyaattan jijjiiruu hin qabdan.",
    },
  },
  {
    id: "tikil-gomen",
    names: { en: "Tikil gomen (cabbage)", am: "ጥቅል ጎመን", om: "Raafuu kaabejii" },
    vitaminK: "high",
    portion: { en: "Cooked cabbage side", am: "የተቀቀለ ጥቅል ጎመን", om: "Kaabejii bilcheessaa" },
    notes: {
      en: "Cabbage is another high vitamin K vegetable. A steady weekly habit is safer than large on-and-off plates.",
      am: "ጥቅል ጎመንም ቫይታሚን ኬ ከፍተኛ ነው። በየሳምንቱ ተመሳሳይ ልማድ ከአንዴ ብዙ ከመብላት ይሻላል።",
      om: "Kaabejiin vitaaminii K ol'aanaa qaba. Torban torban walfakkaataan wayya.",
    },
  },
  {
    id: "teff-injera",
    names: { en: "Teff injera", am: "የጤፍ እንጀራ", om: "Buddeena xaafii" },
    vitaminK: "moderate",
    portion: { en: "Daily injera, as the household usually serves it", am: "የዕለት እንጀራ", om: "Buddeena guyyaa" },
    notes: {
      en: "Injera is the daily staple. Vitamin K is not as high as in gomen, but because people eat it every day, keep the amount familiar rather than doubling it for a few days.",
      am: "እንጀራ የዕለት ምግብ ነው። ከጎመን ያነሰ ቫይታሚን ኬ ቢኖረውም በየቀኑ ስለሚበላ መጠኑን አትጨምሩ።",
      om: "Buddeenni nyaata guyyaati. Hamma beekamaa ta'e nyaadhaa.",
    },
  },
  {
    id: "shiro",
    names: { en: "Shiro (chickpea stew)", am: "ሽሮ", om: "Shiroo" },
    vitaminK: "low",
    portion: { en: "A usual bowl with injera", am: "ከእንጀራ ጋር የተለመደ ሳህን", om: "Saanii beekamaa" },
    notes: {
      en: "Chickpea shiro is a lower vitamin K stew. It is not a reason to avoid the greens served beside it.",
      am: "የሽምብራ ሽሮ ቫይታሚን ኬ ዝቅተኛ ነው። ከጎኑ ያለውን ጎመን ለማስወገድ ምክንያት አይደለም።",
      om: "Shiroon vitaaminii K gadaanaa qaba. Raafuu cinaatti dhiisuu hin barbaachisu.",
    },
  },
  {
    id: "misir",
    names: { en: "Misir wot (lentil stew)", am: "ምስር ወጥ", om: "Ittoo misiraa" },
    vitaminK: "low",
    portion: { en: "A usual bowl", am: "የተለመደ ሳህን", om: "Saanii beekamaa" },
    notes: {
      en: "Lentil stew is a lower vitamin K dish. The greens in a beyaynetu platter change the picture more than the lentils do.",
      am: "የምስር ወጥ ቫይታሚን ኬ ዝቅተኛ ነው። በበየአይነቱ ውስጥ ያለው አትክልት የበለጠ ይለውጣል።",
      om: "Ittoon misiraa vitaaminii K gadaanaa qaba.",
    },
  },
  {
    id: "karia",
    names: { en: "Green chili (karia)", am: "አረንጓዴ ቃሪያ", om: "Qaaraa magariisa" },
    vitaminK: "moderate",
    portion: { en: "A few chilies with a meal, not a large bunch", am: "ከምግብ ጋር ጥቂት ቃሪያ", om: "Qaaraa muraasa" },
    notes: {
      en: "A few green chilies add some vitamin K. A sudden large bunch is a bigger change than the usual two or three.",
      am: "ጥቂት አረንጓዴ ቃሪያ ትንሽ ቫይታሚን ኬ ይጨምራል። ብዙ በድንገት መጨመር ለውጥ ነው።",
      om: "Qaaraan muraasni vitaaminii K xiqqoo dabala.",
    },
  },
  {
    id: "selata",
    names: { en: "Selata (green salad)", am: "ሰላጣ", om: "Salaaxaa" },
    vitaminK: "variable",
    portion: { en: "Depends on how many leaves are in the bowl", am: "በቅጠል ብዛት ይለያያል", om: "Baala irratti hundaa'a" },
    notes: {
      en: "Lettuce and other leaves drive the vitamin K. Tomato and onion add much less. Keep the leafy part of the salad about the same.",
      am: "የሰላጣ ቅጠል ቫይታሚን ኬን ይወስናል። ቲማቲምና ሽንኩርት ያነሰ ነው።",
      om: "Baalli salaaxaa vitaaminii K murteessa.",
    },
  },
  {
    id: "beyaynetu",
    names: { en: "Beyaynetu (fasting platter)", am: "በየአይነቱ", om: "Baayaayinatii" },
    vitaminK: "variable",
    portion: { en: "One platter, noticing which greens are on it", am: "አንድ በየአይነቱ", om: "Baayaayinatii tokko" },
    notes: {
      en: "A beyaynetu platter mixes shiro, lentils, cabbage, and sometimes gomen. The greens, not the chickpeas, are the vitamin K change to notice.",
      am: "በየአይነቱ ሽሮ፣ ምስርና ጎመን ይቀላቅላል። ለውጡ በጎመን በኩል ነው።",
      om: "Baayaayinatiin raafuu wajjin makama. Jijjiiramni raafuu irraa dhufa.",
    },
  },
  {
    id: "buna",
    names: { en: "Buna (coffee)", am: "ቡና", om: "Buna" },
    vitaminK: "low",
    portion: { en: "A coffee ceremony serving", am: "የቡና ሥነ ሥርዓት", om: "Sirna bunaa" },
    notes: {
      en: "Coffee itself is not a meaningful vitamin K source. This note is not about caffeine, blood pressure, or a safe number of cups.",
      am: "ቡና ራሱ ትልቅ የቫይታሚን ኬ ምንጭ አይደለም። ይህ ስለ ካፌይን ወይም ስለ ደም ግፊት አይደለም።",
      om: "Bunni mataan isaa madda vitaaminii K guddaa miti.",
    },
  },
];

export function listFoods(lang = "en") {
  return FOODS.map((food) => ({
    id: food.id,
    name: food.names[lang] || food.names.en,
    vitaminK: food.vitaminK,
    portion: food.portion[lang] || food.portion.en,
    note: food.notes[lang] || food.notes.en,
  }));
}

export function lookupFoods(query, lang = "en") {
  const needle = String(query || "").trim().toLowerCase();
  const rows = listFoods(lang);
  if (!needle) return rows;
  return FOODS.filter((food) => {
    const hay = [food.id, food.vitaminK, ...Object.values(food.names), ...Object.values(food.notes)]
      .join(" ")
      .toLowerCase();
    return hay.includes(needle);
  }).map((food) => rows.find((row) => row.id === food.id));
}

export function foodsByBand(band, lang = "en") {
  return listFoods(lang).filter((food) => food.vitaminK === band);
}
