/*
 * heby-provider-ops/model-cost.ts — an ESTIMATE of what one model request cost, in USD.
 *
 * PURE. No I/O, no import. It reads five counts and multiplies them by a fixed table; it records,
 * charges and limits nothing.
 *
 * Only the models in the table are known. An unknown model, or one whose name merely resembles a
 * known one ("claude-haiku-4-5-x"), gives `null`, never 0: an unknown cost is not a free one. A
 * count that is negative, fractional, not finite, not a number, or too large to add up exactly also
 * gives `null`.
 *
 * Input tokens do NOT include cache tokens: input, cache writes and cache reads are three separate
 * counts, each at its own rate, and they are added up.
 *
 * Rates: Anthropic's pricing page, read on MODEL_PRICES_CHECKED_ON. A change of rates is a change of
 * this file and its date.
 */

/** The day the rates below were read from Anthropic's pricing page. */
export const MODEL_PRICES_CHECKED_ON = "2026-12-23";

/** What a request used. Callers may pass a larger object: only these five fields are read. */
export interface ModelUsageCounts {
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  webSearches: number;
}

/*
 * Rates in units of 1e-8 USD, so the sum is exact in integers:
 * per token 1 USD / 1M tokens = 100 units; per web search 10 USD / 1,000 = 1,000,000 units.
 */
const UNIT = 1e8;
const HAIKU_4_5 = { input: 100, output: 500, cacheWrite: 125, cacheRead: 10, webSearch: 1_000_000 } as const;
const RATES: ReadonlyMap<string, typeof HAIKU_4_5> = new Map([
  ["claude-haiku-4-5", HAIKU_4_5],
  ["claude-haiku-4-5-20251001", HAIKU_4_5],
]);

const count = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;

export function estimateModelCostUsd(model: string, usage: ModelUsageCounts): number | null {
  const rate = RATES.get(model);
  if (!rate) return null;
  const { inputTokens, outputTokens, cacheWriteTokens, cacheReadTokens, webSearches } = usage;
  if (![inputTokens, outputTokens, cacheWriteTokens, cacheReadTokens, webSearches].every(count)) return null;
  const units =
    inputTokens * rate.input +
    outputTokens * rate.output +
    cacheWriteTokens * rate.cacheWrite +
    cacheReadTokens * rate.cacheRead +
    webSearches * rate.webSearch;
  return Number.isSafeInteger(units) ? units / UNIT : null;
}
