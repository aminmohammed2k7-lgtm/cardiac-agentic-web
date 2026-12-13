# oaw-privacy-receipt

Zero-dependency MIT module that builds a privacy receipt for one delegated call. It records the redacted original, the scrubbed outbound text, the consent choice, the peer origin, and a timestamp. The key line is always `No key sent`.

It does not contact the peer. Pair it with a scrub such as `oaw-pii-boundary` before you build the receipt.

## Install

This package is not on the npm registry. From a clone:

```bash
npm install ./packages/oaw-privacy-receipt
```

```bash
git clone https://github.com/aminmohammed2k7-lgtm/cardiac-agentic-web.git
```

```js
import { buildPrivacyReceipt } from "./cardiac-agentic-web/packages/oaw-privacy-receipt/index.mjs";
```

## Use

```js
import { buildPrivacyReceipt, receiptText } from "oaw-privacy-receipt";

const receipt = buildPrivacyReceipt({
  original: "My name is [name removed]. Which foods are high in vitamin K?",
  outbound: "Which foods are high in vitamin K?",
  consent: "allow",
  peerOrigin: "https://ethio-rhd-reference.vercel.app",
  at: "2026-12-12T00:00:00.000Z",
  stripped: ["name"],
});

receipt.key;
// No key sent

receiptText(receipt);
```

`consent` accepts `allow`, `always`, `decline`, or anything else, which is shown as Not asked.

## Test

```bash
node --test test/*.test.mjs
```

From the repository root, `npm test` runs these tests as well.
