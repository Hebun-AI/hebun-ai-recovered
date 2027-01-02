import type { KnowledgeWorkspaceModel } from "@/features/knowledge/workspace-model";
import { KnowledgeRegion, KnowledgeEmptyState, ReferenceMarker } from "./knowledge-region";
import { HebyWhy } from "@/components/command-center/heby-why";

/*
 * Sources (Phase 9 §9) — the primary product surface.
 *
 * When real source records exist, each row would carry its identity, type,
 * origin, lifecycle, eligibility, freshness, attribution, and classification. This
 * region reads no record, so it names
 * the REAL origin taxonomy Enterprise Memory recognizes (the MemorySourceKind
 * union) — without a count: this region reads no record. No fabricated source or trust score.
 */

export function KnowledgeSources({ model }: { model: KnowledgeWorkspaceModel }) {
  return (
    <KnowledgeRegion
      eyebrow="Where knowledge comes from"
      title="Kinds of origin"
      accent
      action={<ReferenceMarker label="Reference" />}
    >
      <div className="flex flex-col gap-3">
        <KnowledgeEmptyState
          title="This list explains the kinds, not your records"
          detail="The documents and facts your organization added are listed at the top of this page. Below are the kinds of origin a record can have."
        />
        <ul className="flex flex-col divide-y divide-border/60 rounded-lg border border-border bg-surface">
          {model.sourceKinds.map((source) => (
            <li key={source.kind} className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:gap-3">
              <div className="flex items-center justify-between gap-2 sm:w-44 sm:shrink-0">
                <span className="truncate text-sm font-medium text-fg">{source.label}</span>
              </div>
              <p className="min-w-0 flex-1 text-meta leading-5 text-fg-muted">{source.describes}</p>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <span className="text-meta uppercase tracking-wide text-fg-muted">Where would a source come from?</span>
          <HebyWhy label="Ask Heby" variant="text" />
        </div>
      </div>
    </KnowledgeRegion>
  );
}
