import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { bpgNextDue, convertCalendar, listCardiacCenters, vitaminKFoods } from "@/lib/mesh";

export function ReferenceDesk() {
  const [gregorian, setGregorian] = useState("2026-12-11");
  const [ethiopian, setEthiopian] = useState("2 Tahsas 2019");
  const [last, setLast] = useState("2026-11-13");
  const [query, setQuery] = useState("gomen");
  const [lang, setLang] = useState("en");
  const [city, setCity] = useState("Bahir Dar");
  const [out, setOut] = useState("Public facts only. No patient record is stored here.");

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl min-w-0 px-4 py-8">
      <p className="text-xs tracking-[0.16em] text-[var(--fg-muted)] uppercase">Public reference node</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl sm:text-5xl">Ethio RHD Reference</h1>
        <Link to="/" className="min-h-11 rounded-full border border-[var(--border)] px-4 py-2">Private workspace</Link>
      </div>
      <p className="mt-3 max-w-2xl text-[var(--fg-muted)]">
        Ethiopian calendar, a 28-day benzathine penicillin date, vitamin K notes, and cardiac follow-up centers. Other sites may call these reads. This is not a dose.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <form className="rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5" onSubmit={(event) => { event.preventDefault(); setOut(JSON.stringify(gregorian ? convertCalendar({ gregorian }) : convertCalendar({ ethiopian }), null, 2)); }}>
          <h2 className="text-2xl">Calendar</h2>
          <label className="mt-3 grid min-w-0 gap-1 text-sm">Gregorian<input className="min-h-11 w-full rounded-xl border border-[var(--border)] px-3" value={gregorian} onChange={(event) => setGregorian(event.target.value)} /></label>
          <label className="mt-3 grid gap-1 text-sm">Ethiopian<input className="min-h-11 w-full rounded-xl border border-[var(--border)] px-3" value={ethiopian} onChange={(event) => setEthiopian(event.target.value)} /></label>
          <button className="mt-4 min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]" type="submit">Convert</button>
        </form>
        <form className="rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5" onSubmit={(event) => { event.preventDefault(); setOut(JSON.stringify(bpgNextDue({ lastInjection: last, asOf: "2026-12-11" }), null, 2)); }}>
          <h2 className="text-2xl">28-day date</h2>
          <label className="mt-3 grid gap-1 text-sm">Last injection<input className="min-h-11 w-full rounded-xl border border-[var(--border)] px-3" value={last} onChange={(event) => setLast(event.target.value)} /></label>
          <button className="mt-4 min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]" type="submit">Next due</button>
        </form>
        <form className="rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5" onSubmit={(event) => { event.preventDefault(); setOut(JSON.stringify(vitaminKFoods({ query, lang }), null, 2)); }}>
          <h2 className="text-2xl">Vitamin K foods</h2>
          <label className="mt-3 grid gap-1 text-sm">Food<input className="min-h-11 w-full rounded-xl border border-[var(--border)] px-3" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <label className="mt-3 grid gap-1 text-sm">Language
            <select className="min-h-11 w-full rounded-xl border border-[var(--border)] px-3" value={lang} onChange={(event) => setLang(event.target.value)}>
              <option value="en">English</option>
              <option value="am">አማርኛ</option>
              <option value="om">Afaan Oromo</option>
            </select>
          </label>
          <button className="mt-4 min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]" type="submit">Look up</button>
        </form>
        <form className="rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5" onSubmit={(event) => { event.preventDefault(); setOut(JSON.stringify(listCardiacCenters({ city, lang: "en" }), null, 2)); }}>
          <h2 className="text-2xl">Follow-up centers</h2>
          <label className="mt-3 grid gap-1 text-sm">City<input className="min-h-11 w-full rounded-xl border border-[var(--border)] px-3" value={city} onChange={(event) => setCity(event.target.value)} /></label>
          <button className="mt-4 min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]" type="submit">List centers</button>
        </form>
      </div>
      <pre className="mt-4 max-w-full overflow-auto rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 text-sm break-words whitespace-pre-wrap">{out}</pre>
    </div>
  );
}
