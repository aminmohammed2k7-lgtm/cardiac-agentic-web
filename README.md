# Cardiac Agentic Web

## What it is

A two-origin open agentic website for rheumatic heart disease follow-up in Ethiopia. Origin 1, [https://cardiac-agentic-origin1.vercel.app/](https://cardiac-agentic-origin1.vercel.app/), is a private patient workspace. Origin 2, [https://ethio-rhd-reference.vercel.app/](https://ethio-rhd-reference.vercel.app/), is a public calendar, a 28-day penicillin date, vitamin K notes, and a clinic directory. There is no server. No dose is calculated.

## How to run

No API key is required for the page calculators or the tests. From a clone, run `npm test` and `npm run check`. The local server commands are under Local preview below. The two live sites already run in a current browser.

## Tech used

Static HTML, CSS, and JavaScript. Open Agentic Web MVP Profile 0.3: HOCON source, a generated `.network.json`, `agent-manifest.json`, and the browser `runtime/` copied from Cognizant. Tests use Node's built-in test runner. The lockfile has no npm dependencies. The sites are two static Vercel projects. Amharic uses Noto Sans Ethiopic under the SIL Open Font License.

## How it meets the challenge

Both sites are public. Each publishes a network JSON file and a browser runtime, and each page is an interface for a person. Origin 2's bridge is an interface another agent site can call. Origin 1 calls Origin 2 only after the visitor allows it. This repository is a significant update after 11 November 2026, described in the next section. English is the default language. Amharic and Afaan Oromo are additional. The demo video is not stored in this repository.

Two-origin **Open Agentic Web** mesh for rheumatic heart disease follow-up in Ethiopia. MVP Profile 0.3. No server code. No API key is required to run the tests or the page calculators.

The 28-day penicillin date, including a date in Pagume, is computed locally on Origin 1 from the injection log. Origin 2 publishes the same calendar. After consent, only a sanitized calendar question is delegated. The date is not written into a patient log.

| Origin | Directory | Production host | Role |
| --- | --- | --- | --- |
| 1 | `origin1-cardiac-companion/` | `https://cardiac-agentic-origin1.vercel.app` | Private patient workspace |
| 2 | `origin2-ethio-rhd-reference/` | `https://ethio-rhd-reference.vercel.app` | Public reference peer |

Origin 1 and Origin 2 switch the visible page chrome among English, Amharic, and Afaan Oromo. That covers headings, forms, empty states, errors, the log confirmation, the assistant status, the privacy receipt words, the judge demo result, and the three clinic-card fact lines. The vitamin K note column, the center focus column, and the city column follow the page language. The four-read sample on Origin 2 uses that same page language for the vitamin K notes and the center names. It writes gomen and Bahir Dar into the search boxes, so a later language switch stays on that sample. Amharic month names from the calendar module are used on the patient schedule, on each clinic-card fact line in that line's language, in the judge Pagume lines, and, when scripts run, on the public calendar results and date columns. With scripts off those columns stay in the English month names. The food notes are the draft strings in `packages/core-tools/vitk-ethiopia.mjs`. English remains in the HTML for a browser with scripts off. The name columns stay side by side in all three languages. An invalid date or search field uses a dark border. Section 6 pass, fail, and pending badges follow the page language.

Shared, zero-dependency modules live in `packages/core-tools/` and are copied into each origin at `vendor/core-tools/` so a Vercel project rooted on one origin still deploys.

## What changed after 11 November 2026

[Cardiac Companion v5.0.0](https://github.com/aminmohammed2k7-lgtm/cardiac-companion) (and the v1 to v4 line before it) is an offline personal medicine record: warfarin and INR display, a penicillin countdown, Ethiopian dates, trilingual strings, and a clinic summary. It has no agent network, no peer site, and no browser model key. Doses were never calculated. That local, non-diagnostic boundary is kept.

This repository is the significant update after 11 November 2026. It does not replace the Android app. It adds a federated browser mesh:

- A 3-agent network on origin 1. The front agent is `care_front_agent` (English, Amharic, Afaan Oromo). `adherence_specialist` calls the local `website_*` actions. `privacy_safety_guard` is a prompt that refuses dosing or diagnosis and tells the front agent which text may go to the other site. Personal fields are removed by `preparePeerCall` in `packages/core-tools/safety-pii-guard.mjs`, a code-level scrub. That scrub and the prompt are separate. The link protocol does not enforce either one. `sly_data` downstream from the guard is an empty allow-list in the runtime, not a protocol rule.
- A public 2-agent peer, `ethio_rhd_reference`. Its front agent is `reference_guide`. The tools are read-only: Ethiopian calendar, 28-day benzathine penicillin date, vitamin K notes on staple foods, and a directory of follow-up centers (Cardiac Center Ethiopia, Tikur Anbessa Specialized Hospital, Tibebe Ghion and Felege Hiwot in Bahir Dar, University of Gondar).
- One-hop linking. Origin 1 whitelists only `https://ethio-rhd-reference.vercel.app`. The visitor sees a consent card before that origin is contacted. The visitor's model key stays in the caller browser (Otari `https://api.otari.ai/api/v1` and `https://eu.api.otari.ai/api/v1`, plus Gemini, Groq, and OpenRouter). A peer manifest cannot replace the router.
- `log_bpg_injection` is a `write`. The page opens a confirmation dialog and does not change the log if the visitor declines.
- Both origins publish `agent-manifest.json`, a resolved `.network.json`, `links.json`, `.well-known/` discovery files, and `bridge/action-bridge.html`. Origin 2 sends `Access-Control-Allow-Origin: *` on every path. Origin 1 sends `*` only on the public agent files, `/.well-known/`, `/runtime/`, and `/bridge/`. The private page pins that header to `https://cardiac-agentic-origin1.vercel.app` so it is not a public CORS API.

## Local preview

From this folder:

```bash
npm test
npm run check
```

Serve the two origins on different host names so a saved key cookie cannot cross them:

```bash
node tools/agentify-website/scripts/serve_site.mjs origin1-cardiac-companion --port 8080 --open-as 127.0.0.1
node tools/agentify-website/scripts/serve_site.mjs origin2-ethio-rhd-reference --port 4174 --open-as localhost
```

`links.json` binds the production peer at `https://ethio-rhd-reference.vercel.app/ethio_rhd_reference`. `local_dev.ethio_rhd_reference` is `http://127.0.0.1:4174/ethio_rhd_reference`. To call the local peer, copy that URL into `networks.cardiac_companion.ethio_rhd_reference`, into the HOCON `tools` and `link_labels`, and add `http://127.0.0.1:4174` to `allowed_peers`, then `npm run build:networks`.

Open AI model settings on the page and paste your own key, or use Connect with Otari / OpenRouter. The key is stored in this origin's browser storage. Delete the setup when you are done, then close the tab.

## Deploy on Vercel ($0, static)

Create two projects from this repository.

1. Origin 1: root directory `origin1-cardiac-companion`, production domain `cardiac-agentic-origin1.vercel.app`.
2. Origin 2: root directory `origin2-ethio-rhd-reference`, production domain `ethio-rhd-reference.vercel.app`.

Origin 2 sets `Access-Control-Allow-Origin: *` on every path so a calling browser can read the public reference. Origin 1 sets `*` only on the public agent files (`agent-manifest.json`, `cardiac_companion.network.json`, `links.json`, `agent-mcp.json`), `/.well-known/`, `/runtime/`, and `/bridge/`. On `/`, `/index.html`, and the other private files, `vercel.json` sets `Access-Control-Allow-Origin` to `https://cardiac-agentic-origin1.vercel.app` and `Cross-Origin-Resource-Policy` to `same-origin`, so a project-level `*` does not make the private page readable by another site. Public agent files, `/.well-known/`, `/runtime/`, and `/bridge/` keep `Access-Control-Allow-Origin: *` and `Cross-Origin-Resource-Policy: cross-origin`. Both origins send `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`. No server function is required. Neither content security policy includes `require-trusted-types-for`. The vendored runtime ships a Trusted Types policy named `agentify-website`, but this deployment does not turn enforcement on. Adding that directive would risk blanking the chat wherever the vendored runtime writes HTML, so it stays off.

`script-src` is `'self' blob:` with no bare `https:`, no `'unsafe-inline'`, and no `'unsafe-eval'`. The page boot watchdog is `boot-watchdog.js`. `style-src` keeps `'unsafe-inline'` because the vendored chat injects a style element (`runtime/ui.js`). The coded-tool worker is served with `default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`, which is the policy `runtime/sandbox-worker.js` requires. `connect-src` names this origin, the partner origin, and the BYOK hosts (`api.otari.ai`, `eu.api.otari.ai`, `otari.ai`, `generativelanguage.googleapis.com`, `api.groq.com`, `openrouter.ai`). `frame-src` on Origin 1 is `'self'` plus Origin 2 only.

## Linked site

Origin 1 calls `https://ethio-rhd-reference.vercel.app/ethio_rhd_reference` (`ethio_rhd_reference` on the consent card, host `ethio-rhd-reference.vercel.app`). The card shows the partner label, the host, and the first 140 characters of the request. **Always allow** skips the card for that host until reload. `care_front_agent` is instructed not to put the name, caregiver, phone, or hospital ID in the request, and to ask `privacy_safety_guard` first. Every real call still passes through `packages/oaw-pii-boundary` before the peer session runs, and the page records a SHA-256 digest of the sanitized payload. `Page.peerPreview` also runs `preparePeerCall`, which strips those fields in code before it builds a payload object. The nsdeploy link protocol does not enforce that boundary. The reference network then runs in this browser on the visitor's key. Origin 2's bridge shares four read-only actions with any caller. It shares no write. Opened in its own tab, that bridge says it shares those public reads and links back to Ethio RHD Reference. Origin 1's bridge says it shares no actions and links back to Cardiac Companion.

The 28-day Pagume example on Origin 1 is computed locally from the last injection plus 28 days. It is not a delegated lookup, and the demo does not write it into the log. Origin 2 publishes the same calendar conversion. After consent, only the sanitized question is sent there.

## Layout

```text
packages/oaw-pii-boundary/       MIT scrub for delegated request text (Section 5)
packages/oaw-ethiopian-calendar/ MIT Ethiopian calendar, including Pagume
packages/oaw-privacy-receipt/    MIT privacy receipt for one delegated call
packages/core-tools/             ethiopian-calendar, bpg-adherence, vitk-ethiopia, safety-pii-guard
origin1-cardiac-companion/       private workspace, cardiac_companion.hocon, runtime/
origin2-ethio-rhd-reference/     public peer, ethio_rhd_reference.hocon, runtime/
tools/agentify-website/          Cognizant build_network.mjs and templates
test/                            node --test, no API key, no network
```

Rebuild after a HOCON edit with `npm run build:networks`. Do not hand-edit `*.network.json`, `agent-mcp.json`, `.well-known/`, or `bridge/action-bridge.html`.

## Reusable community tool

[packages/oaw-pii-boundary](packages/oaw-pii-boundary) scrubs delegated request text. [packages/oaw-ethiopian-calendar](packages/oaw-ethiopian-calendar) converts Gregorian and Ethiopian dates, including a 6th Pagume day in an Ethiopian leap year, and computes a 28-day penicillin date. [packages/oaw-privacy-receipt](packages/oaw-privacy-receipt) builds the privacy receipt. All three are zero-dependency MIT modules. The deployed origins keep their own copies of the calendar and the scrub.

## MVP Profile 0.3 files

Each origin publishes these files. The links below are the live HTTPS files a caller reads. The same files are in this repository under each origin directory.

Origin 1, private workspace:

- https://cardiac-agentic-origin1.vercel.app/agent-manifest.json
- https://cardiac-agentic-origin1.vercel.app/cardiac_companion.network.json
- https://cardiac-agentic-origin1.vercel.app/links.json
- https://cardiac-agentic-origin1.vercel.app/.well-known/nsdeploy.json
- https://cardiac-agentic-origin1.vercel.app/.well-known/nsdeploy-agent.json
- https://cardiac-agentic-origin1.vercel.app/bridge/agent-manifest.json
- https://cardiac-agentic-origin1.vercel.app/agent-mcp.json is static metadata. Its `available` field is false because this bundle does not host a model.

Origin 2, public reference:

- https://ethio-rhd-reference.vercel.app/agent-manifest.json
- https://ethio-rhd-reference.vercel.app/ethio_rhd_reference.network.json
- https://ethio-rhd-reference.vercel.app/links.json
- https://ethio-rhd-reference.vercel.app/.well-known/nsdeploy.json
- https://ethio-rhd-reference.vercel.app/.well-known/nsdeploy-agent.json
- https://ethio-rhd-reference.vercel.app/bridge/agent-manifest.json
- https://ethio-rhd-reference.vercel.app/agent-mcp.json is static metadata. Its `available` field is false for the same reason.

## Screenshots and walkthrough

The GitHub repository is public. A narrated walkthrough is supplied separately by the entrant, in the entrant's own voice. It is not stored in this repository, and this README does not invent a video or an Otari account email. Otari is one BYOK provider in the manifest.

The patient workspace is the first view. Judge demos, the privacy inspector, and the Section 6 checks sit behind the "Judge and spec inspector" control so a clinic visit is not a spec dump.

## How the two origins connect

```text
Origin 1 Cardiac Companion (private page)
  care_front_agent
    adherence_specialist
    privacy_safety_guard
    website tools: schedule, adherence, clinic card, log
  oaw-pii-boundary scrubs every live peer question
        |
        | visitor Allow, then one hop
        v
Origin 2 Ethio RHD Reference (public)
  reference_guide
    reference_librarian
    four read-only bridge actions
```

Identity stays in the page for the visitor. Website tool results and the Origin 2 payload omit the name, caregiver, phone, and hospital ID. The link protocol does not enforce that scrub. The code does.

## Community packages

`oaw-pii-boundary`, `oaw-ethiopian-calendar`, and `oaw-privacy-receipt` are zero-dependency MIT modules in `packages/`. They are not on the public npm registry. No npm token is stored in this repo, so this README does not invent an npm package URL. From a clone:

```bash
npm install ./packages/oaw-pii-boundary
npm install ./packages/oaw-ethiopian-calendar
npm install ./packages/oaw-privacy-receipt
```

`linking.imports` stays `[]`. `tools/agentify-website/scripts/build_network.mjs` warns when that list is non-empty and tells the site to name each partner by its URL in `tools`. Origin 1 does that with `https://ethio-rhd-reference.vercel.app/ethio_rhd_reference` and `allowed_peers`.

Each `byok_providers` entry has a `default_model` that matches the model the vendored settings panel fills in when that provider's key is detected: `models/gemini-3.8-flash` for Gemini, `openai/gpt-oss-120b` for Groq, `alibaba/qwen3.8-flash` for Otari, and `google/gemma-4-31b-it:free` for OpenRouter. The network `model_name` stays `alibaba/qwen3.8-flash` for a visitor who has not chosen another provider. The page also replaces that Otari id when the Provider URL is changed to Gemini, Groq, or OpenRouter and the model box is still empty or still the Otari id.

## Verify interoperability

These do not need a network connection or an API key:

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run check
npm run section6
```

`npm run lint` rejects an em dash or an en dash outside `runtime/` and parses first-party JavaScript with `node --check`. `npm run typecheck` is that same parse: this repository has no TypeScript. `npm run build` regenerates both network files. `npm run section6` is the one-command Section 6 runner (`node --test test/section6.test.mjs`). It checks consent before contact, key isolation, empty `sly_data`, a denied origin, a malformed peer, and the hop limit.

To read both live origins the way a calling browser would, including CORS headers:

```bash
npm run check:partners
```

Header check with `curl -I` for both bridge pages:

```bash
curl -I https://cardiac-agentic-origin1.vercel.app/bridge/action-bridge.html
curl -I https://ethio-rhd-reference.vercel.app/bridge/action-bridge.html
```

Look for `access-control-allow-origin: *` on the bridge pages and on the public JSON files. Origin 2 also sends `content-security-policy` with `frame-ancestors *` and does not send `x-frame-options`. Origin 1's bridge allows `https://ethio-rhd-reference.vercel.app` in `frame-ancestors`. Origin 1's private page sends `frame-ancestors 'none'`. `connect-src` and `frame-src` name Origin 2 and do not end in a bare `https:` source.

That script runs, in order:

```bash
node tools/agentify-website/scripts/check_partner.mjs https://ethio-rhd-reference.vercel.app/ethio_rhd_reference --origin https://cardiac-agentic-origin1.vercel.app
node tools/agentify-website/scripts/check_partner.mjs https://cardiac-agentic-origin1.vercel.app/cardiac_companion --origin https://ethio-rhd-reference.vercel.app
```

`npm test` does not call these URLs.

### Recorded live check, 2026-12-13

`npm run check:partners` exited 0. Trusted Types enforcement is not on: no live response included `require-trusted-types-for`. The vendored file `runtime/trusted-types.js` only defines a policy named `agentify-website`. It is not required by CSP.

What a caller should see on the current deployment:

- Public agent files, `/.well-known/`, `/runtime/`, and `/bridge/` on Origin 1 send `access-control-allow-origin: *` and `cross-origin-resource-policy: cross-origin`.
- Origin 1 `/` and `/index.html` send `access-control-allow-origin: https://cardiac-agentic-origin1.vercel.app` and `cross-origin-resource-policy: same-origin`. They do not send `*`.
- Origin 2 sends `access-control-allow-origin: *` on `/` and on the bridge, with `frame-ancestors *`.
- Neither origin sends `x-frame-options`.
- Origin 1 `bridge/action-bridge.html` includes `frame-ancestors 'self' https://ethio-rhd-reference.vercel.app` and `access-control-allow-origin: *`.
- Origin 1 `/` sends one `content-security-policy` that includes `connect-src` and `frame-src` for `https://ethio-rhd-reference.vercel.app`, `script-src 'self' blob:`, and `frame-ancestors 'none'`. `style-src` includes `'unsafe-inline'` because `runtime/ui.js` injects a style element. Scripts do not use `'unsafe-inline'` or `'unsafe-eval'`.

Origin 2, read from Origin 1:

```text
Read: https://ethio-rhd-reference.vercel.app/agent-manifest.json (200)
Read: https://ethio-rhd-reference.vercel.app/ethio_rhd_reference.network.json (200)
Read: https://ethio-rhd-reference.vercel.app/links.json (200)
Read: https://ethio-rhd-reference.vercel.app/bridge/action-bridge.html (200)
Read: https://ethio-rhd-reference.vercel.app/runtime/action-bridge.js (200)
Read: https://ethio-rhd-reference.vercel.app/bridge/agent-manifest.json (200)
Read: https://ethio-rhd-reference.vercel.app/bridge/bridge-actions.js (200)
OK: https://ethio-rhd-reference.vercel.app/ethio_rhd_reference can be called from https://cardiac-agentic-origin1.vercel.app.
```

Origin 1, read from Origin 2:

```text
Read: https://cardiac-agentic-origin1.vercel.app/agent-manifest.json (200)
Read: https://cardiac-agentic-origin1.vercel.app/cardiac_companion.network.json (200)
Read: https://cardiac-agentic-origin1.vercel.app/links.json (200)
Read: https://cardiac-agentic-origin1.vercel.app/bridge/action-bridge.html (200)
Read: https://cardiac-agentic-origin1.vercel.app/runtime/action-bridge.js (200)
Read: https://cardiac-agentic-origin1.vercel.app/bridge/agent-manifest.json (200)
OK: https://cardiac-agentic-origin1.vercel.app/cardiac_companion can be called from https://ethio-rhd-reference.vercel.app.
```

An earlier check the same day, before `vercel.json` pinned the private page, still saw `*` on the Origin 1 HTML root from the project dashboard. That value is replaced when the route sets the same header. The private page is not a public CORS API. A route that set only `frame-ancestors` also replaced the catch-all policy, so the page rule carries the full policy.

## Built for this challenge vs vendored Cognizant runtime

The work written for this challenge is the two-origin cardiac mesh. That includes the agents (`care_front_agent`, `adherence_specialist`, `privacy_safety_guard` on origin 1, and `reference_guide` on origin 2), the page actions, the Ethiopian calendar, adherence and vitamin K modules, the code-level scrub in `packages/core-tools/safety-pii-guard.mjs`, and the keyless judge demo with its privacy receipt.

`origin1-cardiac-companion/runtime/` and `origin2-ethio-rhd-reference/runtime/` are copied, unmodified Cognizant Open Agentic Web runtime code. `tools/agentify-website/` is the copied build tooling from the same project. Those files stay under the Apache License 2.0. See [NOTICE](NOTICE).

## License

Application code in this repository is under the MIT License, copyright Amin Mohammed. See [LICENSE](LICENSE).

`origin1-cardiac-companion/runtime/` and `origin2-ethio-rhd-reference/runtime/` are copied Cognizant Open Agentic Web runtime code from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web). Those copies stay unmodified and remain under the Apache License 2.0. The build script and HOCON templates in `tools/agentify-website/` come from the same project and stay under Apache 2.0. Noto Sans Ethiopic is included under the SIL Open Font License. The full notice is in [NOTICE](NOTICE).
