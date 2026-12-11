import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { gregorianToEthiopian, lookupFoods, nextBpgDue, preparePeerCall, REFUSALS, summarizeAdherence } from "@/lib/mesh";

type Lang = "en" | "am" | "om";

const PROFILE = {
  name: "Abebe Bekele",
  caregiver: "Almaz Tadesse",
  phone: "+251911234567",
  hospitalId: "TASH-10428",
};

const SEED = ["2025-12-12", "2026-01-09", "2026-02-06", "2026-03-06", "2026-04-03", "2026-05-01", "2026-05-29", "2026-06-26", "2026-07-24", "2026-08-21", "2026-09-18", "2026-10-16", "2026-11-13"];

const COPY: Record<Lang, Record<string, string>> = {
  en: {
    kicker: "Private workspace · this device",
    title: "Cardiac Companion",
    lede: "Benzathine penicillin dates, 12-month adherence, and a clinic card. Not a dose. Not a diagnosis.",
    next: "Next injection",
    adherence: "12-month adherence",
    log: "Log an injection",
    date: "Date",
    save: "Review and save",
    card: "Clinic prep card",
    print: "Print card",
    ask: "Care mesh",
    placeholder: "Ask for the next date, adherence, a clinic card, or vitamin K foods",
    send: "Send",
    reference: "Public reference",
    confirmTitle: "Log this injection?",
    confirmBody: "This saves the date on this device only. Nothing is sent to a hospital, and nothing is saved until you confirm.",
    confirm: "Save injection",
    decline: "Don't save",
    consentTitle: "Ask Ethio RHD Reference?",
    consentBody: "The question below is what would leave this page. Names, phone numbers, and hospital IDs are already removed. Your model key stays in this browser.",
    allow: "Allow this question",
    hold: "Don't send",
    sample: "Sample record",
    received: "Received / expected",
    agents: "care front · adherence · privacy guard",
  },
  am: {
    kicker: "የግል መዝገብ · በዚህ መሣሪያ",
    title: "Cardiac Companion",
    lede: "የቤንዛቲን ፔኒሲሊን ቀን፣ የ12 ወር ተከታታይነት እና የክሊኒክ ካርድ። መጠን አይደለም። ምርመራ አይደለም።",
    next: "ቀጣይ መርፌ",
    adherence: "የ12 ወር ተከታታይነት",
    log: "መርፌ መዝግብ",
    date: "ቀን",
    save: "አረጋግጥና አስቀምጥ",
    card: "የክሊኒክ ካርድ",
    print: "ካርድ አትም",
    ask: "የእንክብካቤ መረብ",
    placeholder: "ስለ ቀጣይ ቀን፣ ተከታታይነት፣ ካርድ ወይም ስለ ጎመን ይጠይቁ",
    send: "ላክ",
    reference: "የሕዝብ ማጣቀሻ",
    confirmTitle: "ይህ መርፌ ይመዘገብ?",
    confirmBody: "ቀኑ በዚህ መሣሪያ ብቻ ይቀመጣል። ወደ ሆስፒታል አይላክም። እስኪያረጋግጡ ድረስ ምንም አይቀየርም።",
    confirm: "መርፌ አስቀምጥ",
    decline: "አታስቀምጥ",
    consentTitle: "Ethio RHD Reference ይጠየቅ?",
    consentBody: "ከዚህ ገጽ የሚወጣው ጥያቄ ይህ ነው። ስም፣ ስልክ እና የሆስፒታል መለያ ተወግደዋል። ቁልፍዎ በዚህ አሳሽ ይቆያል።",
    allow: "ጥያቄውን ፍቀድ",
    hold: "አትላክ",
    sample: "ናሙና መዝገብ",
    received: "የደረሰ / የሚጠበቅ",
    agents: "የፊት ወኪል · ተከታታይነት · ግላዊነት",
  },
  om: {
    kicker: "Galmee dhuunfaa · meeshaa kana",
    title: "Cardiac Companion",
    lede: "Guyyaa peenisilinii, hordoffii ji'a 12, fi kaardii kilinikaa. Doozii miti. Qorannoo miti.",
    next: "Injekshinii itti aanu",
    adherence: "Hordoffii ji'a 12",
    log: "Injekshinii galmeessi",
    date: "Guyyaa",
    save: "Mirkaneessiitii kuusi",
    card: "Kaardii kilinikaa",
    print: "Kaardii maxxansi",
    ask: "Marxoo kunuunsa",
    placeholder: "Guyyaa itti aanu, hordoffii, kaardii yookaan raafuu gaafadhu",
    send: "Ergi",
    reference: "Wabii ummataa",
    confirmTitle: "Injekshinii kun galmaa'uu?",
    confirmBody: "Guyyaan meeshaa kana qofa irratti kuufama. Hospitaala hin seenu. Hanga mirkaneessitanitti hin jijjiiramu.",
    confirm: "Injekshinii kuusi",
    decline: "Hin kuusin",
    consentTitle: "Ethio RHD Reference gaafadhaa?",
    consentBody: "Gaaffiin fuula kanaa bahan kun. Maqaan, bilbilli fi eenyumna hospitaalaa haqameera. Furtuun keessan bilisaa kana keessa tura.",
    allow: "Gaaffii kana eeyyami",
    hold: "Hin ergin",
    sample: "Galmee fakkeenyaa",
    received: "Fudhatame / eegamu",
    agents: "fuuldura · hordoffii · iccitii",
  },
};

type Msg = { role: "user" | "mesh"; text: string };

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function loadInjections() {
  try {
    const raw = localStorage.getItem("cardiac-companion-preview");
    if (!raw) return SEED;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED;
  } catch {
    return SEED;
  }
}

export function CareWorkspace() {
  const [lang, setLang] = useState<Lang>("en");
  const [ready, setReady] = useState(false);
  const [injections, setInjections] = useState<string[]>(SEED);
  const [date, setDate] = useState("2026-12-11");
  const [pendingDate, setPendingDate] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [showCard, setShowCard] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [consent, setConsent] = useState<{ request: string; redactions: string[] } | null>(null);
  const t = COPY[lang];

  useEffect(() => {
    setInjections(loadInjections());
    setReady(true);
  }, []);

  const asOf = ready ? todayIso() : "2026-12-11";
  const last = injections.at(-1) || SEED.at(-1)!;
  const due = useMemo(() => (ready ? nextBpgDue(last, asOf) : null), [ready, last, asOf]);
  const adherence = useMemo(
    () => (ready ? summarizeAdherence({ anchor: SEED[0], injections, asOf }) : null),
    [ready, injections, asOf],
  );

  function commit(nextDate: string) {
    const next = [...injections, nextDate].sort();
    setInjections(next);
    localStorage.setItem("cardiac-companion-preview", JSON.stringify(next));
    setNote(lang === "am" ? "በዚህ መሣሪያ ተቀምጧል።" : lang === "om" ? "Meeshaa kana irratti kuufame." : "Saved on this device.");
  }

  function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const user: Msg = { role: "user", text: trimmed };
    const clinical = preparePeerCall({ request: trimmed, profile: PROFILE });
    if (!clinical.ok) {
      setMessages((prev) => [...prev, user, { role: "mesh", text: clinical.message }]);
      return;
    }
    if (/log|መዝግብ|galmeess/i.test(trimmed)) {
      setPendingDate(date);
      setMessages((prev) => [...prev, user, { role: "mesh", text: t.confirmBody }]);
      return;
    }
    if (/card|ካርድ|kaardii|print|maxxans/i.test(trimmed)) {
      setShowCard(true);
      setMessages((prev) => [...prev, user, { role: "mesh", text: t.card }]);
      return;
    }
    if (/vitamin|gomen|ጎመን|raafuu|food|injera|calendar|tahsas|meskerem|center|hospital|bahir|ባሕር/i.test(trimmed)) {
      setConsent({ request: clinical.payload?.request ?? trimmed.slice(0, 140), redactions: clinical.redactions });
      setMessages((prev) => [...prev, user]);
      return;
    }
    const line = due
      ? `${t.next}: ${due.nextDue} · ${due.nextDueEthiopian.label}. ${t.adherence}: ${adherence?.percent ?? "—"}% (${adherence?.classification}).`
      : t.lede;
    setMessages((prev) => [...prev, user, { role: "mesh", text: line }]);
  }

  function allowPeer() {
    if (!consent) return;
    const foods = lookupFoods("gomen", lang).slice(0, 2).map((food) => `${food.name}: ${food.note}`).join(" ");
    const eth = gregorianToEthiopian(asOf);
    const reply = `${eth.label} · ${foods}`;
    setMessages((prev) => [...prev, { role: "mesh", text: reply }]);
    setConsent(null);
  }

  const percent = adherence?.percent ?? 0;
  const below = adherence?.classification === "below";

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-4 pt-8 pb-2">
        <div>
          <p className="font-sans text-xs tracking-[0.16em] text-[var(--fg-muted)] uppercase">{t.kicker}</p>
          <h1 className="mt-1 text-4xl sm:text-5xl">{t.title}</h1>
        </div>
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
          {(["en", "am", "om"] as Lang[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={`min-h-11 rounded-full px-3 text-sm ${lang === code ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "border border-[var(--border)] bg-[var(--bg-elevated)]"}`}
            >
              {code === "en" ? "English" : code === "am" ? "አማርኛ" : "Oromo"}
            </button>
          ))}
          <Link to="/reference" className="min-h-11 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-sm">
            {t.reference}
          </Link>
        </div>
      </header>
      <p className="mx-auto w-full max-w-6xl px-4 pb-6 text-[var(--fg-muted)]">{t.lede}</p>
      <main className="mx-auto grid w-full max-w-6xl gap-4 px-4 pb-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="grid min-w-0 gap-4 sm:grid-cols-2">
          <article className="rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow)]">
            <h2 className="text-2xl">{t.next}</h2>
            <p className="mt-3 font-mono text-3xl tabular-nums">{due ? due.nextDue : "—"}</p>
            <p className="mt-1">{due ? due.nextDueEthiopian.label : ""}</p>
            <p className="mt-3 text-sm text-[var(--fg-muted)]">{due ? due.status : ""}</p>
          </article>
          <article className="rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow)]">
            <h2 className="text-2xl">{t.adherence}</h2>
            <p className={`mt-3 font-mono text-3xl tabular-nums ${below ? "text-[var(--danger)]" : ""}`}>
              {adherence ? `${adherence.percent}%` : "—"}
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--bg)]">
              <div className="bar-fill h-full bg-[var(--accent)] transition-[width] duration-300" style={{ width: `${Math.min(percent, 100)}%` }} />
            </div>
            <p className="mt-2 text-sm text-[var(--fg-muted)]">
              {t.received} {adherence ? `${adherence.received} / ${adherence.expected}` : "—"} · {adherence?.classification}
            </p>
            <p className="text-sm text-[var(--fg-muted)]">
              {adherence ? `missed ${adherence.missedCount} · late ${adherence.lateCount}` : ""}
            </p>
          </article>
          <article className="rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:col-span-2">
            <h2 className="text-2xl">{t.log}</h2>
            <form
              className="mt-3 flex min-w-0 flex-wrap items-end gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (injections.includes(date)) {
                  setNote(lang === "am" ? "ቀኑ አስቀድሞ ተመዝግቧል።" : lang === "om" ? "Guyyaan kun dursee galmaa'eera." : "That date is already in the log.");
                  return;
                }
                setPendingDate(date);
              }}
            >
              <label className="grid gap-1 text-sm">
                {t.date}
                <input className="min-h-11 w-full max-w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
              </label>
              <button type="submit" className="min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]">{t.save}</button>
            </form>
            <p className="mt-2 min-h-5 text-sm text-[var(--fg-muted)]" role="status">{note}</p>
            <p className="text-xs tracking-wide text-[var(--fg-subtle)] uppercase">{t.sample} · {PROFILE.name}</p>
          </article>
          <article className={`print-card rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:col-span-2 ${showCard ? "" : "hidden"}`}>
            <h2 className="text-2xl">{t.card}</h2>
            <div className="mt-3 grid gap-1">
              <p>{COPY.en.card} · {COPY.am.card} · {COPY.om.card}</p>
              <p className="text-xl">{PROFILE.name}</p>
              <p className="font-mono text-sm">{PROFILE.hospitalId}</p>
              <p>{due ? `${due.nextDue} · ${due.nextDueEthiopian.label}` : ""}</p>
              <p>{adherence ? `${adherence.percent}% ${adherence.classification}` : ""}</p>
              <p className="text-sm text-[var(--fg-muted)]">{REFUSALS.en}</p>
              <p className="text-sm">{REFUSALS.am}</p>
              <p className="text-sm">{REFUSALS.om}</p>
            </div>
          </article>
          <div className="sm:col-span-2">
            <button type="button" className="min-h-11 rounded-full border border-[var(--border)] px-4" onClick={() => { setShowCard(true); window.print(); }}>
              {t.print}
            </button>
          </div>
        </section>
        <aside className="flex min-h-[32rem] min-w-0 flex-col rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow)]">
          <div className="px-1 pb-3">
            <h2 className="text-2xl">{t.ask}</h2>
            <p className="text-sm text-[var(--fg-muted)]">{t.agents}</p>
          </div>
          <div className="flex flex-1 flex-col gap-3 overflow-auto px-1" aria-live="polite">
            {messages.length === 0 && <p className="text-sm text-[var(--fg-muted)]">{t.lede}</p>}
            {messages.map((message, index) => (
              <p key={index} className={`max-w-[95%] rounded-2xl px-3 py-2 text-sm ${message.role === "user" ? "ml-auto bg-[var(--accent)] text-[var(--accent-fg)]" : "bg-[var(--bg)]"}`}>
                {message.text}
              </p>
            ))}
          </div>
          <form
            className="mt-3 flex min-w-0 gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              ask(draft);
              setDraft("");
            }}
          >
            <label className="sr-only" htmlFor="ask">{t.ask}</label>
            <input id="ask" className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3" value={draft} placeholder={t.placeholder} onChange={(event) => setDraft(event.target.value)} />
            <button className="min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]" type="submit">{t.send}</button>
          </form>
        </aside>
      </main>
      {pendingDate && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-[color-mix(in_oklab,var(--fg)_28%,transparent)] px-4" role="presentation">
          <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="modal-card w-full max-w-md rounded-[28px] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow)]">
            <h2 id="confirm-title" className="text-2xl">{t.confirmTitle}</h2>
            <p className="mt-2">{t.confirmBody}</p>
            <p className="mt-3 font-mono text-lg tabular-nums">{pendingDate}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                className="min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]"
                onClick={() => {
                  commit(pendingDate);
                  setPendingDate(null);
                }}
              >
                {t.confirm}
              </button>
              <button type="button" className="min-h-11 rounded-full border border-[var(--border)] px-4" onClick={() => { setPendingDate(null); setNote(t.decline); }}>
                {t.decline}
              </button>
            </div>
          </div>
        </div>
      )}
      {consent && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-[color-mix(in_oklab,var(--fg)_28%,transparent)] px-4">
          <div role="dialog" aria-modal="true" aria-labelledby="consent-title" className="modal-card w-full max-w-md rounded-[28px] bg-[var(--bg-elevated)] p-6">
            <h2 id="consent-title" className="text-2xl">{t.consentTitle}</h2>
            <p className="mt-2 text-sm text-[var(--fg-muted)]">{t.consentBody}</p>
            <p className="mt-3 text-sm">ethio-rhd-reference.vercel.app · ethio_rhd_reference</p>
            <p className="mt-3 rounded-2xl bg-[var(--bg)] p-3 text-sm">{consent.request}</p>
            <p className="mt-2 text-xs text-[var(--fg-subtle)]">{consent.redactions.join(" · ") || "no personal fields in this question"}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className="min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]" onClick={allowPeer}>{t.allow}</button>
              <button type="button" className="min-h-11 rounded-full border border-[var(--border)] px-4" onClick={() => setConsent(null)}>{t.hold}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
