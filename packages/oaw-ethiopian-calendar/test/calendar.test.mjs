import assert from "node:assert/strict";
import test from "node:test";
import * as published from "../index.mjs";
import * as guard from "../../core-tools/ethiopian-calendar.mjs";

test("Pagume converts both ways and matches the core calendar", () => {
  assert.equal(published.gregorianToEthiopian("2024-09-10").label, "5 Pagume 2016");
  assert.equal(published.gregorianToEthiopian("2024-09-10", "am").label, "5 ጳጉሜ 2016");
  assert.equal(published.gregorianToEthiopian("2024-09-10", "am").label, guard.gregorianToEthiopian("2024-09-10", "am").label);
  assert.equal(published.gregorianToEthiopian("2024-09-10").pagume, true);
  assert.equal(published.ethiopianToGregorian("5 Pagume 2016").iso, "2024-09-10");
  assert.throws(() => published.ethiopianToGregorian("6 Pagume 2016"), /not a real day/);
  assert.equal(published.ethiopianToGregorian("6 Pagume 2015").iso, "2023-09-11");
  assert.equal(published.pagumeWindow("2026-12-13").due.nextDueEthiopian.label, guard.pagumeWindow("2026-12-13").due.nextDueEthiopian.label);
  for (const iso of ["2023-09-12", "2024-09-11", "2024-08-13", "2026-11-13", "2026-12-11"]) {
    assert.equal(published.gregorianToEthiopian(iso).label, guard.gregorianToEthiopian(iso).label);
    assert.deepEqual(published.nextBpgDue(iso, "2026-12-12"), guard.nextBpgDue(iso, "2026-12-12"));
  }
});
