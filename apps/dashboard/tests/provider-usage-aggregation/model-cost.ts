/*
 * MODEL COST — an estimate in USD from five counts, for claude-haiku-4-5 only.
 *
 *     UNKNOWN IS NULL, NEVER ZERO      CACHE TOKENS ARE NOT INSIDE INPUT TOKENS
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { estimateModelCostUsd, MODEL_PRICES_CHECKED_ON, type ModelUsageCounts } from "../../src/features/heby-provider-ops/model-cost";

const NONE: ModelUsageCounts = { inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, webSearches: 0 };
const M = 1_000_000;
const cost = (usage: Partial<ModelUsageCounts>, model = "claude-haiku-4-5") => estimateModelCostUsd(model, { ...NONE, ...usage });

/* The rates: per 1M tokens input 1, output 5, cache write 1.25, cache read 0.10; 10 per 1,000 web searches. */
assert.equal(cost({ inputTokens: M }), 1);
assert.equal(cost({ outputTokens: M }), 5);
assert.equal(cost({ cacheWriteTokens: M }), 1.25);
assert.equal(cost({ cacheReadTokens: M }), 0.1);
assert.equal(cost({ webSearches: 1000 }), 10);
assert.equal(cost({ webSearches: 1 }), 0.01);
assert.equal(cost({}), 0, "a known model with nothing used costs nothing");

/* Input does not contain the cache: the three are added, each at its own rate. */
assert.equal(cost({ inputTokens: M, cacheWriteTokens: M, cacheReadTokens: M }), 2.35);
assert.equal(cost({ inputTokens: 1200, outputTokens: 350, cacheWriteTokens: 4000, cacheReadTokens: 20_000, webSearches: 2 }), 0.02995);
assert.equal(cost({ inputTokens: 1 }), 0.000001, "one token is exact, without float noise");

/* The dated model is the same model; nothing else is known. */
assert.equal(cost({ inputTokens: M, outputTokens: M }, "claude-haiku-4-5-20251001"), 6);
for (const model of ["claude-haiku-4-5-x", "claude-haiku-4-5-20251002", "claude-haiku-4", "Claude-Haiku-4-5", " claude-haiku-4-5", "claude-sonnet-4-5", "", "toString", "__proto__"]) {
  assert.equal(cost({ inputTokens: M }, model), null, `unknown model is null, not zero: ${JSON.stringify(model)}`);
}

/* A count that is not a whole, finite, non-negative number gives null. */
for (const bad of [-1, 0.5, 1.000001, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN, Number.MAX_SAFE_INTEGER + 2]) {
  for (const field of Object.keys(NONE) as (keyof ModelUsageCounts)[]) {
    assert.equal(cost({ [field]: bad }), null, `${field} = ${bad}`);
  }
}
assert.equal(estimateModelCostUsd("claude-haiku-4-5", { ...NONE, inputTokens: "5" as unknown as number }), null, "a string is not a count");
assert.equal(cost({ outputTokens: Number.MAX_SAFE_INTEGER }), null, "a sum too large to be exact is not guessed");

/* Callers pass a larger record: only the five fields are read. */
const record = { ...NONE, inputTokens: M, provider: "claude", model: "ignored", costUsd: 999, totalTokens: 123 };
assert.equal(estimateModelCostUsd("claude-haiku-4-5", record), 1);

/* The rates carry the day they were read. */
assert.equal(MODEL_PRICES_CHECKED_ON, "2026-12-23");

/* Pure: no import of any kind. */
const SOURCE = readFileSync("src/features/heby-provider-ops/model-cost.ts", "utf8");
assert.doesNotMatch(SOURCE, /^\s*import\s/m, "the estimate imports nothing");

console.log("PASS provider-usage-aggregation model-cost");
