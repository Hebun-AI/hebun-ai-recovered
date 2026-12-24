/*
 * heby-provider-ops/usage-cost.ts — the ESTIMATE shown beside recorded usage (TD-11). PURE.
 *
 * It folds the per-model totals through the list prices in `model-cost.ts`. It is never a bill: the
 * totals are already a lower bound, and the provider may charge a price this file does not know. A
 * model without a known price is counted in `unpricedCalls`, never priced as another or as zero.
 */
import { estimateModelCostUsd } from "./model-cost";
import type { RecordedUsageGroup } from "./usage-contracts";

export interface RecordedCostEstimate {
  /** Null when no measured call has a known price: an unknown cost is never shown as zero. */
  readonly usd: number | null;
  /** Measured calls the amount leaves out because their model has no known price. */
  readonly unpricedCalls: number;
}

export function estimateRecordedCost(byModel: readonly RecordedUsageGroup[]): RecordedCostEstimate {
  let usd: number | null = null;
  let unpricedCalls = 0;
  for (const group of byModel) {
    if (group.fullyMeasuredCalls === 0) continue;
    const cost = estimateModelCostUsd(group.key, group);
    if (cost === null) unpricedCalls += group.fullyMeasuredCalls;
    else usd = (usd ?? 0) + cost;
  }
  return { usd, unpricedCalls };
}

/** Small amounts keep four decimals, and neither a positive nor an unknown amount is shown as zero. */
export function formatEstimatedUsd(usd: number | null): string {
  if (usd === null) return "Not known";
  if (usd > 0 && usd < 0.0001) return "under $0.0001";
  const digits = usd > 0 && usd < 1 ? 4 : 2;
  return `$${usd.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}
