import { i as __toESM } from "../_runtime.mjs";
import { a as listCardiacCenters, n as bpgNextDue, r as convertCalendar, u as vitaminKFoods } from "./mesh-t8qo7rfg.mjs";
import { q as require_react, x as require_jsx_runtime, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/reference-NEX99N1j.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ReferenceDesk() {
	const [gregorian, setGregorian] = (0, import_react.useState)("2026-12-11");
	const [ethiopian, setEthiopian] = (0, import_react.useState)("2 Tahsas 2019");
	const [last, setLast] = (0, import_react.useState)("2026-11-13");
	const [query, setQuery] = (0, import_react.useState)("gomen");
	const [lang, setLang] = (0, import_react.useState)("en");
	const [city, setCity] = (0, import_react.useState)("Bahir Dar");
	const [out, setOut] = (0, import_react.useState)("Public facts only. No patient record is stored here.");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto min-h-screen w-full max-w-5xl min-w-0 px-4 py-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs tracking-[0.16em] text-[var(--fg-muted)] uppercase",
				children: "Public reference node"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex flex-wrap items-end justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-4xl sm:text-5xl",
					children: "Ethio RHD Reference"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: "min-h-11 rounded-full border border-[var(--border)] px-4 py-2",
					children: "Private workspace"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 max-w-2xl text-[var(--fg-muted)]",
				children: "Ethiopian calendar, a 28-day benzathine penicillin date, vitamin K notes, and cardiac follow-up centers. Other sites may call these reads. This is not a dose."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 grid gap-4 md:grid-cols-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5",
						onSubmit: (event) => {
							event.preventDefault();
							setOut(JSON.stringify(gregorian ? convertCalendar({ gregorian }) : convertCalendar({ ethiopian }), null, 2));
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-2xl",
								children: "Calendar"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 grid min-w-0 gap-1 text-sm",
								children: ["Gregorian", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "min-h-11 w-full rounded-xl border border-[var(--border)] px-3",
									value: gregorian,
									onChange: (event) => setGregorian(event.target.value)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 grid gap-1 text-sm",
								children: ["Ethiopian", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "min-h-11 w-full rounded-xl border border-[var(--border)] px-3",
									value: ethiopian,
									onChange: (event) => setEthiopian(event.target.value)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "mt-4 min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]",
								type: "submit",
								children: "Convert"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5",
						onSubmit: (event) => {
							event.preventDefault();
							setOut(JSON.stringify(bpgNextDue({
								lastInjection: last,
								asOf: "2026-12-11"
							}), null, 2));
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-2xl",
								children: "28-day date"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 grid gap-1 text-sm",
								children: ["Last injection", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "min-h-11 w-full rounded-xl border border-[var(--border)] px-3",
									value: last,
									onChange: (event) => setLast(event.target.value)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "mt-4 min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]",
								type: "submit",
								children: "Next due"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5",
						onSubmit: (event) => {
							event.preventDefault();
							setOut(JSON.stringify(vitaminKFoods({
								query,
								lang
							}), null, 2));
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-2xl",
								children: "Vitamin K foods"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 grid gap-1 text-sm",
								children: ["Food", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "min-h-11 w-full rounded-xl border border-[var(--border)] px-3",
									value: query,
									onChange: (event) => setQuery(event.target.value)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 grid gap-1 text-sm",
								children: ["Language", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "min-h-11 w-full rounded-xl border border-[var(--border)] px-3",
									value: lang,
									onChange: (event) => setLang(event.target.value),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "en",
											children: "English"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "am",
											children: "አማርኛ"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "om",
											children: "Afaan Oromo"
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "mt-4 min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]",
								type: "submit",
								children: "Look up"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5",
						onSubmit: (event) => {
							event.preventDefault();
							setOut(JSON.stringify(listCardiacCenters({
								city,
								lang: "en"
							}), null, 2));
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-2xl",
								children: "Follow-up centers"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 grid gap-1 text-sm",
								children: ["City", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "min-h-11 w-full rounded-xl border border-[var(--border)] px-3",
									value: city,
									onChange: (event) => setCity(event.target.value)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "mt-4 min-h-11 rounded-full bg-[var(--accent)] px-4 text-[var(--accent-fg)]",
								type: "submit",
								children: "List centers"
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
				className: "mt-4 max-w-full overflow-auto rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 text-sm break-words whitespace-pre-wrap",
				children: out
			})
		]
	});
}
var SplitComponent = ReferenceDesk;
//#endregion
export { SplitComponent as component };
