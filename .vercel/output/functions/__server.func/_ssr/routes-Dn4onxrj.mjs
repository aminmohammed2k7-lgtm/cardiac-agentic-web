import { i as __toESM } from "../_runtime.mjs";
import { c as preparePeerCall, i as gregorianToEthiopian, l as summarizeAdherence, o as lookupFoods, s as nextBpgDue, t as REFUSALS } from "./mesh-t8qo7rfg.mjs";
import { q as require_react, x as require_jsx_runtime, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-Dn4onxrj.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var PROFILE = {
	name: "Abebe Bekele",
	caregiver: "Almaz Tadesse",
	phone: "+251911234567",
	hospitalId: "TASH-10428"
};
var SEED = [
	"2025-12-12",
	"2026-01-09",
	"2026-02-06",
	"2026-03-06",
	"2026-04-03",
	"2026-05-01",
	"2026-05-29",
	"2026-06-26",
	"2026-07-24",
	"2026-08-21",
	"2026-09-18",
	"2026-10-16",
	"2026-11-13"
];
var COPY = {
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
		agents: "care front · adherence · privacy guard"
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
		agents: "የፊት ወኪል · ተከታታይነት · ግላዊነት"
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
		agents: "fuuldura · hordoffii · iccitii"
	}
};
function todayIso() {
	const now = /* @__PURE__ */ new Date();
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
function CareWorkspace() {
	const [lang, setLang] = (0, import_react.useState)("en");
	const [ready, setReady] = (0, import_react.useState)(false);
	const [injections, setInjections] = (0, import_react.useState)(SEED);
	const [date, setDate] = (0, import_react.useState)("2026-12-11");
	const [pendingDate, setPendingDate] = (0, import_react.useState)(null);
	const [note, setNote] = (0, import_react.useState)("");
	const [showCard, setShowCard] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)("");
	const [messages, setMessages] = (0, import_react.useState)([]);
	const [consent, setConsent] = (0, import_react.useState)(null);
	const t = COPY[lang];
	(0, import_react.useEffect)(() => {
		setInjections(loadInjections());
		setReady(true);
	}, []);
	const asOf = ready ? todayIso() : "2026-12-11";
	const last = injections.at(-1) || SEED.at(-1);
	const due = (0, import_react.useMemo)(() => ready ? nextBpgDue(last, asOf) : null, [
		ready,
		last,
		asOf
	]);
	const adherence = (0, import_react.useMemo)(() => ready ? summarizeAdherence({
		anchor: SEED[0],
		injections,
		asOf
	}) : null, [
		ready,
		injections,
		asOf
	]);
	function commit(nextDate) {
		const next = [...injections, nextDate].sort();
		setInjections(next);
		localStorage.setItem("cardiac-companion-preview", JSON.stringify(next));
		setNote(lang === "am" ? "በዚህ መሣሪያ ተቀምጧል።" : lang === "om" ? "Meeshaa kana irratti kuufame." : "Saved on this device.");
	}
	function ask(text) {
		const trimmed = text.trim();
		if (!trimmed) return;
		const user = {
			role: "user",
			text: trimmed
		};
		const clinical = preparePeerCall({
			request: trimmed,
			profile: PROFILE
		});
		if (!clinical.ok) {
			setMessages((prev) => [
				...prev,
				user,
				{
					role: "mesh",
					text: clinical.message
				}
			]);
			return;
		}
		if (/log|መዝግብ|galmeess/i.test(trimmed)) {
			setPendingDate(date);
			setMessages((prev) => [
				...prev,
				user,
				{
					role: "mesh",
					text: t.confirmBody
				}
			]);
			return;
		}
		if (/card|ካርድ|kaardii|print|maxxans/i.test(trimmed)) {
			setShowCard(true);
			setMessages((prev) => [
				...prev,
				user,
				{
					role: "mesh",
					text: t.card
				}
			]);
			return;
		}
		if (/vitamin|gomen|ጎመን|raafuu|food|injera|calendar|tahsas|meskerem|center|hospital|bahir|ባሕር/i.test(trimmed)) {
			setConsent({
				request: clinical.payload?.request ?? trimmed.slice(0, 140),
				redactions: clinical.redactions
			});
			setMessages((prev) => [...prev, user]);
			return;
		}
		const line = due ? `${t.next}: ${due.nextDue} · ${due.nextDueEthiopian.label}. ${t.adherence}: ${adherence?.percent ?? "—"}% (${adherence?.classification}).` : t.lede;
		setMessages((prev) => [
			...prev,
			user,
			{
				role: "mesh",
				text: line
			}
		]);
	}
	function allowPeer() {
		if (!consent) return;
		const foods = lookupFoods("gomen", lang).slice(0, 2).map((food) => `${food.name}: ${food.note}`).join(" ");
		const reply = `${gregorianToEthiopian(asOf).label} · ${foods}`;
		setMessages((prev) => [...prev, {
			role: "mesh",
			text: reply
		}]);
		setConsent(null);
	}
	const percent = adherence?.percent ?? 0;
	const below = adherence?.classification === "below";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-4 pt-8 pb-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-sans text-xs tracking-[0.16em] text-[var(--fg-muted)] uppercase",
					children: t.kicker
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-1 text-4xl sm:text-5xl",
					children: t.title
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex w-full min-w-0 flex-wrap items-center gap-2",
					children: [[
						"en",
						"am",
						"om"
					].map((code) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setLang(code),
						className: `min-h-11 rounded-full px-3 text-sm ${lang === code ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "border border-[var(--border)] bg-[var(--bg-elevated)]"}`,
						children: code === "en" ? "English" : code === "am" ? "አማርኛ" : "Oromo"
					}, code)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/reference",
						className: "min-h-11 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-sm",
						children: t.reference
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mx-auto w-full max-w-6xl px-4 pb-6 text-[var(--fg-muted)]",
				children: t.lede
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "mx-auto grid w-full max-w-6xl gap-4 px-4 pb-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "grid min-w-0 gap-4 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow)]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-2xl",
									children: t.next
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-3 font-mono text-3xl tabular-nums",
									children: due ? due.nextDue : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1",
									children: due ? due.nextDueEthiopian.label : ""
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-3 text-sm text-[var(--fg-muted)]",
									children: due ? due.status : ""
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow)]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-2xl",
									children: t.adherence
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `mt-3 font-mono text-3xl tabular-nums ${below ? "text-[var(--danger)]" : ""}`,
									children: adherence ? `${adherence.percent}%` : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-3 h-2 overflow-hidden rounded-full bg-[var(--bg)]",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "bar-fill h-full bg-[var(--accent)] transition-[width] duration-300",
										style: { width: `${Math.min(percent, 100)}%` }
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-2 text-sm text-[var(--fg-muted)]",
									children: [
										t.received,
										" ",
										adherence ? `${adherence.received} / ${adherence.expected}` : "—",
										" · ",
										adherence?.classification
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-[var(--fg-muted)]",
									children: adherence ? `missed ${adherence.missedCount} · late ${adherence.lateCount}` : ""
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:col-span-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-2xl",
									children: t.log
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									className: "mt-3 flex min-w-0 flex-wrap items-end gap-3",
									onSubmit: (event) => {
										event.preventDefault();
										if (injections.includes(date)) {
											setNote(lang === "am" ? "ቀኑ አስቀድሞ ተመዝግቧል።" : lang === "om" ? "Guyyaan kun dursee galmaa'eera." : "That date is already in the log.");
											return;
										}
										setPendingDate(date);
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "grid gap-1 text-sm",
										children: [t.date, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: "min-h-11 w-full max-w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3",
											type: "date",
											value: date,
											onChange: (event) => setDate(event.target.value),
											required: true
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]",
										children: t.save
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 min-h-5 text-sm text-[var(--fg-muted)]",
									role: "status",
									children: note
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs tracking-wide text-[var(--fg-subtle)] uppercase",
									children: [
										t.sample,
										" · ",
										PROFILE.name
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: `print-card rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:col-span-2 ${showCard ? "" : "hidden"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-2xl",
								children: t.card
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3 grid gap-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
										COPY.en.card,
										" · ",
										COPY.am.card,
										" · ",
										COPY.om.card
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xl",
										children: PROFILE.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono text-sm",
										children: PROFILE.hospitalId
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: due ? `${due.nextDue} · ${due.nextDueEthiopian.label}` : "" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: adherence ? `${adherence.percent}% ${adherence.classification}` : "" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-[var(--fg-muted)]",
										children: REFUSALS.en
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm",
										children: REFUSALS.am
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm",
										children: REFUSALS.om
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "sm:col-span-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "min-h-11 rounded-full border border-[var(--border)] px-4",
								onClick: () => {
									setShowCard(true);
									window.print();
								},
								children: t.print
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					className: "flex min-h-[32rem] min-w-0 flex-col rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow)]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-1 pb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-2xl",
								children: t.ask
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-[var(--fg-muted)]",
								children: t.agents
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-1 flex-col gap-3 overflow-auto px-1",
							"aria-live": "polite",
							children: [messages.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-[var(--fg-muted)]",
								children: t.lede
							}), messages.map((message, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `max-w-[95%] rounded-2xl px-3 py-2 text-sm ${message.role === "user" ? "ml-auto bg-[var(--accent)] text-[var(--accent-fg)]" : "bg-[var(--bg)]"}`,
								children: message.text
							}, index))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							className: "mt-3 flex min-w-0 gap-2",
							onSubmit: (event) => {
								event.preventDefault();
								ask(draft);
								setDraft("");
							},
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "sr-only",
									htmlFor: "ask",
									children: t.ask
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "ask",
									className: "min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3",
									value: draft,
									placeholder: t.placeholder,
									onChange: (event) => setDraft(event.target.value)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]",
									type: "submit",
									children: t.send
								})
							]
						})
					]
				})]
			}),
			pendingDate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-20 grid place-items-center bg-[color-mix(in_oklab,var(--fg)_28%,transparent)] px-4",
				role: "presentation",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "dialog",
					"aria-modal": "true",
					"aria-labelledby": "confirm-title",
					className: "modal-card w-full max-w-md rounded-[28px] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow)]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "confirm-title",
							className: "text-2xl",
							children: t.confirmTitle
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2",
							children: t.confirmBody
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 font-mono text-lg tabular-nums",
							children: pendingDate
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-5 flex flex-wrap gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]",
								onClick: () => {
									commit(pendingDate);
									setPendingDate(null);
								},
								children: t.confirm
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "min-h-11 rounded-full border border-[var(--border)] px-4",
								onClick: () => {
									setPendingDate(null);
									setNote(t.decline);
								},
								children: t.decline
							})]
						})
					]
				})
			}),
			consent && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-20 grid place-items-center bg-[color-mix(in_oklab,var(--fg)_28%,transparent)] px-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "dialog",
					"aria-modal": "true",
					"aria-labelledby": "consent-title",
					className: "modal-card w-full max-w-md rounded-[28px] bg-[var(--bg-elevated)] p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "consent-title",
							className: "text-2xl",
							children: t.consentTitle
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-[var(--fg-muted)]",
							children: t.consentBody
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-sm",
							children: "ethio-rhd-reference.vercel.app · ethio_rhd_reference"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 rounded-2xl bg-[var(--bg)] p-3 text-sm",
							children: consent.request
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-xs text-[var(--fg-subtle)]",
							children: consent.redactions.join(" · ") || "no personal fields in this question"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-5 flex flex-wrap gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]",
								onClick: allowPeer,
								children: t.allow
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "min-h-11 rounded-full border border-[var(--border)] px-4",
								onClick: () => setConsent(null),
								children: t.hold
							})]
						})
					]
				})
			})
		]
	});
}
var SplitComponent = CareWorkspace;
//#endregion
export { SplitComponent as component };
