# oaw-ethiopian-calendar

Zero-dependency MIT module for the Ethiopian calendar, including Pagume, and for a 28-day benzathine penicillin date. It does not choose a dose.

The same rules ship in `packages/core-tools/ethiopian-calendar.mjs` and in each origin's `vendor/core-tools/` copy.

## Install

This package is not on the npm registry. From a clone:

```bash
npm install ./packages/oaw-ethiopian-calendar
```

```bash
git clone https://github.com/aminmohammed2k7-lgtm/cardiac-agentic-web.git
```

```js
import { gregorianToEthiopian } from "./cardiac-agentic-web/packages/oaw-ethiopian-calendar/index.mjs";
```

## Use

```js
import { gregorianToEthiopian, ethiopianToGregorian, nextBpgDue } from "oaw-ethiopian-calendar";

gregorianToEthiopian("2024-09-10").label;
// 5 Pagume 2016

ethiopianToGregorian("5 Pagume 2016").iso;
// 2024-09-10

nextBpgDue("2024-08-13", "2024-09-10").nextDue;
// 2024-09-10
```

`nextBpgDue` returns the date 28 days after the last injection, plus an Ethiopian label and a status of overdue, due, or upcoming.

## Test

```bash
node --test test/*.test.mjs
```

From the repository root, `npm test` runs these tests as well.
