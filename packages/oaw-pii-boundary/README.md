# oaw-pii-boundary

Zero-dependency MIT module for text a page may delegate to another origin. MVP Profile 0.3 Section 5. It does not send anything. The caller decides what to do with the scrubbed string.

It matches `packages/core-tools/safety-pii-guard.mjs` on phones, hospital IDs, known names, and labeled names, including `my name is`, `my caregiver is`, Amharic `ስሜ`, and Afaan Oromo `maqaan koo`. A structured `caregiver` field is dropped by the core guard. The link protocol does not enforce this scrub.

## Install

These three packages are not published to the npm registry yet. Do not invent a version number. Copy the folder, or import it from a clone of this repository:

```bash
git clone https://github.com/aminmohammed2k7-lgtm/cardiac-agentic-web.git
node --input-type=module -e "import { scrubText } from './cardiac-agentic-web/packages/oaw-pii-boundary/index.mjs'; console.log(scrubText('call +251911234567'))"
```

Inside this repository the import path is `packages/oaw-pii-boundary/index.mjs`.

## Use

```js
import { findIdentifiers, redactAndReport, scrubText } from "oaw-pii-boundary";

const request = "My name is Abebe Bekele. Please call +251911234567. Hospital ID TASH-10428. Which foods are high in vitamin K?";
const knownNames = ["Abebe Bekele"];

const found = findIdentifiers(request, { knownNames });
const report = redactAndReport(request, { knownNames });

// report.scrubbed is the only text that should leave this origin.
// report.redactions is [{ kind: "phone", count: 1 }, { kind: "hospital-id", count: 1 }, { kind: "name", count: 1 }]
// Keep the original request and the redaction list on this device.
const outbound = scrubText(request, { knownNames });
```

`redactAndReport` returns `{ scrubbed, redactions: [{ kind, count }] }`.

## Test

```bash
node --test test/*.test.mjs
```

From the repository root, `npm test` runs these tests as well.
