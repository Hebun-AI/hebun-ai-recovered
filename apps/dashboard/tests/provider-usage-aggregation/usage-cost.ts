/*
 * TD-11 — the estimate beside recorded usage: folded per model, never a zero for an unknown price,
 * and the card that shows it says "estimated", its date and what it leaves out. Pure; no database.
 */
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RecordedUsageCard } from "../../src/components/platform-providers/recorded-usage-card";
import { estimateRecordedCost, formatEstimatedUsd } from "../../src/features/heby-provider-ops/usage-cost";
import { emptyRecordedUsageTotals, type RecordedProviderUsage, type RecordedUsageGroup } from "../../src/features/heby-provider-ops/usage-contracts";

const group = (key: string, over: Partial<RecordedUsageGroup>): RecordedUsageGroup => ({ ...emptyRecordedUsageTotals(), key, ...over });

const haiku = group("claude-haiku-4-5-20251001", {
  recordedCalls: 3, fullyMeasuredCalls: 2, unknownTokenRows: 1, failedCalls: 1,
  inputTokens: 1_000_000, outputTokens: 200_000, cacheWriteTokens: 100_000, cacheReadTokens: 1_000_000, webSearches: 10, totalTokens: 2_300_000,
});
const unknown = group("some-other-model", { recordedCalls: 4, fullyMeasuredCalls: 4, inputTokens: 5, outputTokens: 5, totalTokens: 10 });

/* 1 + 1 + 0.125 + 0.10 + 0.10 */
const one = estimateRecordedCost([haiku]);
assert.ok(one.usd !== null && Math.abs(one.usd - 2.325) < 1e-9, `got ${one.usd}`);
assert.equal(one.unpricedCalls, 0);
const both = estimateRecordedCost([haiku, unknown]);
assert.equal(both.usd, one.usd, "an unknown model adds no amount");
assert.equal(both.unpricedCalls, 4, "and is counted as left out");
/* Nothing measured, or nothing priced: unknown, never $0.00. */
const failedOnly = group("claude-haiku-4-5-20251001", { recordedCalls: 3, unknownTokenRows: 3, failedCalls: 3 });
for (const none of [[], [failedOnly], [unknown]]) {
  assert.equal(estimateRecordedCost(none).usd, null);
  assert.equal(formatEstimatedUsd(estimateRecordedCost(none).usd), "Not known");
}

assert.equal(formatEstimatedUsd(2.325), "$2.33");
assert.equal(formatEstimatedUsd(1234.5), "$1,234.50");
assert.equal(formatEstimatedUsd(0.0083), "$0.0083");
assert.equal(formatEstimatedUsd(0.00001), "under $0.0001", "a positive amount is never shown as zero");
assert.equal(formatEstimatedUsd(0), "$0.00");
console.log("ok estimate: folded per model, unknown prices left out and counted");

const usage: RecordedProviderUsage = {
  totals: { ...haiku, recordedCalls: 7, fullyMeasuredCalls: 6 },
  byProvider: [haiku],
  byModel: [haiku, unknown],
  byDay: [group("2026-12-23", haiku)],
  byPurpose: [group("work-planning", { ...haiku, key: "work-planning" }), group("something-new", { ...unknown, key: "something-new" })],
  unrecordedCalls: 2,
  media: { calls: 3, measuredCalls: 1, inputTokens: 50, outputTokens: 5 },
};
const text = (u: RecordedProviderUsage) =>
  renderToStaticMarkup(createElement(RecordedUsageCard, { read: { status: "read", usage: u } }))
    .replace(/<!-- -->/g, "").replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const shown = text(usage);
for (const expected of [
  "Estimated cost $2.33", "Not a bill. Leaves out 7 calls that were not measured or have no known price.",
  "1,000,000 read · 100,000 written", "Web searches 10",
  "Not measured 3", "1 failed before an answer · 0 not fully reported · 2 with no usage record",
  "AI plans", "something-new", "Image and video generations 3", "1 reported tokens: 50 input · 5 output",
  "Only the provider can say what it charged.",
]) assert.ok(shown.includes(expected), `the card shows: ${expected}\n${shown}`);
assert.ok(!/holds no pricing/.test(shown), "the old claim is gone");

const lost = text({ ...usage, totals: emptyRecordedUsageTotals(), byProvider: [], byModel: [], byDay: [], byPurpose: [], unrecordedCalls: 5 });
assert.ok(lost.includes("Estimated cost Not known") && !lost.includes("$0.00"), "only unmeasured calls: the cost is not known, not zero");
const priced = text({ ...usage, byModel: [haiku], media: { calls: 0, measuredCalls: 0, inputTokens: 0, outputTokens: 0 } });
assert.match(priced, /List prices checked \d{4}-\d\d-\d\d\. Not a bill\./);
assert.ok(!priced.includes("Image and video generations"), "no media line when there was none");
console.log("ok card: estimate labelled, dated, and honest about what it leaves out");
console.log("PASS TD-11 usage cost");
