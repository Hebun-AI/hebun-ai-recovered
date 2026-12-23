/*
 * heby-commands/read-commands.server.ts — the server execution of READ slash commands (S1).
 *
 * A READ command answers from a source this repository ALREADY HAS. It performs no provider
 * request, constructs no transport, and imports no model client — a read cannot become a model call
 * here because there is nothing in this module that could make one.
 *
 * WHAT IS ACTUALLY BEHIND EACH COMMAND (audited against the shipped code, not assumed):
 *
 *   /status /refresh /agents /workflows   the Executive Overview — a REAL derived read model that
 *                                         is explicitly non-authoritative. Every result says so.
 *   /providers /model /connectivity        the provider-ops view — the Director's durable
 *                                         permission, server configuration, credential PRESENCE,
 *                                         and which transport the config would select. It never
 *                                         carries a key, a health figure, a cost, or a latency,
 *                                         and it never collapses those states into one boolean.
 *   /usage                                 (R2F.1) recorded provider usage — the tenant's own
 *                                         durable message rows, totalled. Provider-REPORTED token
 *                                         counts only: no price, no currency, no budget, and the
 *                                         totals are stated as lower bounds because a call whose
 *                                         local record never persisted leaves no row to count.
 *   /security                              the Security Center source map — a truthful statement of
 *                                         what each security source can and cannot prove. It
 *                                         reports the ABSENCE of a live feed as the finding it is.
 *   /history                               the durable conversation the operator is actually in.
 *   /search                                (KNOWLEDGE-SEARCH-V1) the KR3 retrieval seam, the same one
 *                                         Heby's evidence uses, as a ranked list of the tenant's own
 *                                         records — lexical, each pointing at /source.
 *   /brief                                 (EVIDENCE-DECISION-BRIEF-1) the same search and Governance
 *                                         reading, arranged as a decision brief by fixed rules — no
 *                                         model, no AI interpretation.
 *   /knowledge /source                     (K1) the canonical Knowledge authority — knowledge_facts
 *                                         joined to its active knowledge_nodes row, read
 *                                         tenant-scoped over the durable control-plane database. It
 *                                         reports the tenant's REAL knowledge — empty until somebody
 *                                         ingests some — and it states each Knowledge capability
 *                                         SEPARATELY rather than collapsing them into
 *                                         "Knowledge connected".
 *
 * Commands with no source never reach this module: the registry marks them unavailable and the
 * pure planner refuses them before any server call is made.
 *
 * The tenant is resolved SERVER-SIDE, exactly as the answer flow does. The client supplies only a
 * command id, its arguments, and the route it is on — never identity, tenancy, or authority.
 *
 * Server-only. Dependencies are injectable so the whole surface is provable with no database, no
 * network, and no key.
 */

import {
  resolveHebyWorkspace,
  resolveHebyWorkspaceContext,
  type HebySourceClass,
} from "@/features/heby-integration";
import type { TenantContext } from "@/features/auth/tenant/tenant-context";
import {
  resolveSources,
  type ExecutiveOverviewLike,
  type SourceResolution,
} from "@/features/heby-runtime";
import { readServerHebyOverview } from "@/features/heby-runtime/overview-source.server";
import {
  resolveConversationRepoOrNull,
  type ConversationScope,
  type DurableConversationRepository,
} from "@/features/heby-conversation/durable-conversation-repository.server";
import {
  readProviderOpsView,
  type ProviderOpsView,
} from "@/features/heby-provider-ops/provider-connectivity-projection.server";
import { readRecordedProviderUsage } from "@/features/heby-provider-ops/provider-usage-aggregation.server";
import {
  hasNoRecordedUsage,
  type RecordedProviderUsageRead,
} from "@/features/heby-provider-ops/usage-contracts";
import { MODEL_PRICES_CHECKED_ON } from "@/features/heby-provider-ops/model-cost";
import { estimateRecordedCost, formatEstimatedUsd } from "@/features/heby-provider-ops/usage-cost";
/*
 * `hasConnectedSecurityFeed` is deliberately NOT imported any more. It answers "is any class
 * connected", which this command was using to answer "is a live feed connected" — two different
 * questions that gave the same answer only while nothing was connected. The command now reads the
 * classes directly, so the two questions cannot be conflated again by an import.
 */
import { listSecuritySources } from "@/features/security-center/source-map";
import { listSecurityFindings } from "@/features/security-center/findings";
import {
  describeKnowledgeRecord,
  readKnowledgeAvailability,
  readKnowledgeSourceByName,
  searchKnowledge,
  type KnowledgeReadDeps,
} from "@/features/knowledge/knowledge-read.server";
import { KNOWLEDGE_PROVENANCE, type KnowledgeSourceRecord } from "@/features/knowledge/contracts";
import { RETRIEVAL_PROVENANCE, buildRetrievalEvidence } from "@/features/knowledge-retrieval";
import {
  describeKnowledgeGovernanceStanding,
  isGovernanceConfirmed,
  readKnowledgeGovernanceStandings,
  type KnowledgeGovernanceStanding,
} from "@/features/heby-answer/knowledge-evidence.server";
import { excerptOf, exclusionLines, renderDecisionBrief } from "./decision-brief";
import { findHebyCommandById } from "./registry";
import { readWorkRegister, type WorkRegister } from "@/features/organizational-work/read-work.server";
import type { AgentOriginationAvailability } from "@/features/origination-availability/contracts";
import { readOriginationAvailability } from "@/features/origination-availability/read-origination-availability.server";
import { composeActionPlan, PLAN_PROVENANCE } from "./action-plan";
import { readOrganizationAuthority } from "@/features/organization-authority/read-organization.server";
import { ORGANIZATION_STRUCTURE_UNAVAILABLE, type OrganizationStructure } from "@/features/organization-authority/contracts";
import { planClarificationLines, PLAN_INTENT_PROVENANCE, PLAN_INTENT_TITLE, resolvePlanDepartment } from "./plan-intent";
import {
  observeRecordedActHistory,
  observeSubjectActHistory,
  type ObserveGovernanceActivityDeps,
} from "@/features/governance-activity/observe.server";
import {
  ACT_SUBJECT_REFERENCE_KINDS,
  RECORDED_ACT_PAGE_LIMIT,
  type ActSubject,
  type RecordedActHistoryResult,
  type SubjectActHistoryResult,
} from "@/features/governance-activity/contracts";
import type { HebyCommandResult } from "./contracts";
import { PERFORMANCE_PROVENANCE, readPerformance, renderPerformance } from "./performance-read.server";

/** The single client-controlled input. It carries NO authority. */
export interface HebyReadCommandInput {
  /** A registry command id. Anything unknown is refused. */
  readonly commandId: string;
  readonly args: readonly string[];
  /** The route the surface is on, used only to scope which read models are consulted. */
  readonly route: string;
  /** An opaque conversation reference, re-verified against the tenant server-side. */
  readonly conversationId?: string;
  /**
   * NATURAL-LANGUAGE ACTION PLANNING — `/plan` reached from an ordinary message, whose text is the
   * one argument. It only makes the read STRICTER: the department must be resolved against
   * Organization Authority before anything is planned. It grants nothing.
   */
  readonly phrasing?: "natural-language";
}

export interface HebyReadCommandDeps {
  readonly resolveTenant: () => Promise<TenantContext | null>;
  /** HEBY-OBSERVED-PERFORMANCE-READ-1 — the `/performance` composition. Injectable for proof. */
  readonly readPerformance?: typeof readPerformance;
  /** HEBY ORGANIZATIONAL ACTION PLANNING — the two released reads `/plan` composes. Injectable for proof. */
  readonly readWork?: (tenant: TenantContext) => Promise<WorkRegister>;
  readonly readOriginationAvailability?: (tenant: TenantContext) => Promise<AgentOriginationAvailability>;
  /** NATURAL-LANGUAGE ACTION PLANNING — the department structure, through Organization Authority's one read seam. */
  readonly readStructure?: (tenant: TenantContext) => Promise<OrganizationStructure>;
  readonly readOverview?: () => ExecutiveOverviewLike | undefined;
  readonly readProviderOps?: () => Promise<ProviderOpsView>;
  /**
   * R2F.1 — the recorded-usage aggregation seam. THE SAME function the provider matrix calls;
   * there is deliberately no second computation of a total inside command dispatch, because two
   * implementations of one number is how two surfaces come to disagree about it.
   */
  readonly readUsage?: (tenant: TenantContext) => Promise<RecordedProviderUsageRead>;
  readonly getConversationRepo?: () => DurableConversationRepository | null;
  /** K1 — the canonical Knowledge read seam. Injectable so the flow is provable with no database. */
  readonly knowledge?: KnowledgeReadDeps;
  /** KNOWLEDGE-SEARCH-V1 — Governance's standing per result. Injectable so fail-closed is provable. */
  readonly readKnowledgeStandings?: typeof readKnowledgeGovernanceStandings;
  /**
   * R7.1.1 — the recorded act history seam. THE SAME reader the Governance Activity observation
   * uses, reached through the projection that owns it rather than through any audit writer: the
   * writers mix reads and writes, and a Heby file holding a reference into one of them would be a
   * file a reviewer must check symbol by symbol. G6C settled that shape for Governance; this
   * follows it rather than inventing a second arrangement.
   */
  readonly readActHistory?: (
    tenant: TenantContext,
    deps?: ObserveGovernanceActivityDeps,
  ) => Promise<RecordedActHistoryResult>;
  /**
   * SUBJECT-ACT-HISTORY-1 — the SUBJECT-scoped reader, reached through the same projection seam
   * and for the same reason. It is a separate dep rather than an optional parameter on the one
   * above so a test that drives one cannot accidentally satisfy the other.
   */
  readonly readSubjectActHistory?: (
    tenant: TenantContext,
    subject: ActSubject,
    deps?: ObserveGovernanceActivityDeps,
  ) => Promise<SubjectActHistoryResult>;
}

export type HebyReadCommandResult =
  | { readonly status: "unauthorized" }
  /** The command id was not a runnable READ command. Nothing was read. */
  | { readonly status: "rejected"; readonly reason: string }
  | { readonly status: "ok"; readonly result: HebyCommandResult };

/**
 * R7.1.1 — what `/audit` is reading, and the one thing it can never be.
 *
 * Named as a constant so the sentence lives in one place and a test can read it rather than
 * restating it.
 */
const ACT_HISTORY_PROVENANCE =
  "audit_log — Hebun's own append-only record of acts it carried out, scoped to your organization. " +
  "It records what AUTHORIZED actors did: unauthenticated and refused attempts are never written " +
  "to it, so it is not an intrusion log and cannot show an attack, a breach or a threat.";

/** The closing note. States the bound and the limit, so neither has to be inferred. */
const ACT_HISTORY_CLOSING: readonly string[] = Object.freeze([
  "This is Hebun's record of its own acts — not everything your organization did, and not a provider or execution history.",
  "A recorded act is what happened, not a judgement about it. `rejected` means a governed rule refused an act and nothing changed.",
]);

const OVERVIEW_PROVENANCE =
  "Executive Overview read model — derived and non-authoritative. It is not a live execution feed.";

/**
 * K1 — the honest closing note for every Knowledge read. It states the three things an operator
 * would otherwise have to infer: how knowledge gets in and what standing it arrives with, that
 * being readable is not being findable, and that settled knowledge never speaks for the current
 * runtime.
 *
 * It once opened by saying no ingestion path existed. One does, so that line was a lie appended to
 * every Knowledge read — including reads of records somebody had just ingested.
 *
 * DELIBERATELY WORDED WITHOUT THE R-WORD — and this comment observes the same rule, because the
 * rule is about the FILE. The g2 and k4 firewalls forbid any `heby-commands` file from naming a
 * Governance approval mutation, so that Heby can never look like it offers one, and they scan the
 * raw file: a denial reads the same as an offer to a regular expression. The standing is stated
 * here as "provisional draft, stored but not reviewed"; the formal version lives where it belongs,
 * in the Knowledge capability map's `cannotProve`, which this command already renders.
 */
const KNOWLEDGE_CLOSING = [
  "Plain text is ingested through the Knowledge workspace and lands as a provisional draft — stored is not reviewed, and nobody has endorsed it by putting it there. An empty result means your organization has none stored, not that a read failed.",
  "/search finds it by its words only. There is no embedding or semantic retrieval over it: knowledge here is findable by wording, not by meaning.",
  "Knowledge describes its own subject. It never states what the system is doing now; for that, the live read models remain the source.",
] as const;

/**
 * R2F.1 — the honest closing note for a recorded-usage read.
 *
 * It states the three things an operator would otherwise have to infer: that these are counts
 * the provider reported and Hebun stored rather than an account balance, that an unmeasured
 * call's tokens are unknown, and that a cost is an estimate from list prices (TD-11). Written as a floor, on purpose — see the aggregation module's header.
 */
const USAGE_CLOSING = [
  "These are RECORDED totals: token counts the provider reported and Hebun durably stored. They are not a bill, not a charge, and not an account balance.",
  "They are a lower bound. Tokens of a call that was not measured are unknown, and nothing here can recover them.",
  `Any cost shown is an estimate from the provider's public list prices, checked ${MODEL_PRICES_CHECKED_ON}. Only the provider can say what it charged. There is no budget and no limit attached to these numbers.`,
] as const;

const USAGE_PROVENANCE =
  "Durable model call records, scoped to your tenant. Provider-reported token counts; cost is an estimate, no budget.";

/**
 * Render one Knowledge record with its own provenance and standing intact.
 *
 * KGSC-1 — the approval line is Governance's reading, never the record's own claim: a record that
 * names a decision Governance does not hold reads NOT confirmed, and an unanswered read says so.
 */
function knowledgeRecordLines(
  record: KnowledgeSourceRecord,
  standing: KnowledgeGovernanceStanding | "unavailable",
): readonly string[] {
  const lines = [describeKnowledgeRecord(record), `  ${describeKnowledgeGovernanceStanding(standing)}`];
  if (record.statement) lines.push(`  ${record.statement}`);
  if (record.effectiveFrom || record.effectiveUntil) {
    lines.push(
      `  Effective: ${record.effectiveFrom ?? "not stated"} → ${record.effectiveUntil ?? "no end stated"}.`,
    );
  }
  if (record.nextReviewAt) lines.push(`  Next review: ${record.nextReviewAt}.`);
  if (record.health) lines.push(`  Declared health: ${record.health}.`);
  return lines;
}

/**
 * KGSC-1 — Governance's standing for each record, through the one shared reader. When it cannot
 * answer, every record reads `unavailable` and is still shown: a missing answer hides nothing and
 * decides nothing.
 */
async function standingsOf(
  tenant: TenantContext,
  records: readonly KnowledgeSourceRecord[],
  deps: HebyReadCommandDeps,
): Promise<readonly (KnowledgeGovernanceStanding | "unavailable")[]> {
  if (records.length === 0) return [];
  const read = await (deps.readKnowledgeStandings ?? readKnowledgeGovernanceStandings)(tenant, records).catch(
    () => ({ status: "unavailable" }) as const,
  );
  return read.status === "read" ? read.standings : records.map(() => "unavailable" as const);
}

/*
 * KNOWLEDGE-SEARCH-V1 — what a search result is, and what it is not. Stated on every search so a
 * ranked list is never read as a judgement about the knowledge.
 */
const SEARCH_CLOSING = [
  "Lexical search: records are matched and ordered by the words they share with your query, not by meaning. A record worded differently — or in another language — may not be found.",
  "Order is a text-match score only. It does not say a record is true, current or approved; each result states its own standing.",
] as const;
function assertServerRuntime(): void {
  if (typeof window !== "undefined") {
    throw new Error("Heby read commands are server-only.");
  }
}

/** Departments through Organization Authority's one read seam; any failure is `unavailable`, never "none". */
async function readStructureThroughAuthority(tenant: TenantContext): Promise<OrganizationStructure> {
  const read = await readOrganizationAuthority(tenant);
  return read.status === "available" ? read.organization.structure : ORGANIZATION_STRUCTURE_UNAVAILABLE;
}

function ok(command: string, title: string, lines: readonly string[], provenance: string): HebyReadCommandResult {
  return { status: "ok", result: { command, title, lines, tone: "info", provenance } };
}

function unavailable(command: string, title: string, lines: readonly string[], provenance: string): HebyReadCommandResult {
  return { status: "ok", result: { command, title, lines, tone: "unavailable", provenance } };
}

/* ═══════════════════════════════════════════════════════════════════════════
 * SUBJECT-ACT-HISTORY-1 — `/audit <subject-ref>`
 *
 * ── THE VERB IS "RECORDED", AND IT IS NOT A STYLE CHOICE ─────────────────────
 *
 * Every line below says what HEBUN RECORDED, never what happened. The ledger is a record of acts
 * Hebun carried out; it is not a record of the world. "Hebun recorded a `work.reference-declared`
 * act by a human" is provable from a row. "The human declared what this work concerns" is a
 * stronger sentence that only the Work authority's own semantics could license, and this command
 * holds none of them.
 *
 *     RECORDED ACT != WORLD EVENT != WORK PROGRESS != COMPLETION != VERIFICATION
 *
 * ── AND THE EMPTY CASE IS THE ONE THAT MATTERS MOST ──────────────────────────
 *
 * Zero acts renders as "Hebun has no recorded acts for this subject in this record" and never as
 * "nothing happened". Work performed outside Hebun, before this ledger existed, or through a
 * surface that writes no audit row is invisible here and entirely real. Rendering absence of
 * record as absence of activity would be the exact inference this whole capability exists to
 * refuse — and it is the inference a reader makes automatically unless the sentence forbids it.
 * ═════════════════════════════════════════════════════════════════════════ */

/** The one sentence a zero result may say, and the one it may not. */
const SUBJECT_ACT_EMPTY_LINES: readonly string[] = Object.freeze([
  "Hebun has no recorded acts for this subject in this record.",
  "That is a statement about Hebun's record, NOT about the world: the ledger was read successfully " +
    "and holds nothing for this subject.",
  "Work done outside Hebun, done before this record existed, or done through a surface that writes " +
    "no act leaves no row here and is no less real. This is not evidence that nothing happened.",
]);

/** Stated on every subject answer, so the four non-inferences never have to be inferred. */
const SUBJECT_ACT_CLOSING: readonly string[] = Object.freeze([
  "A recorded act is what Hebun recorded doing. It is not progress, not completion and not verification of this subject.",
  "This is Hebun's record of its own acts — not everything your organization did about this thing.",
]);

/**
 * Resolve `work-item/<uuid>` to the `entity_type` + `entity_id` its writers stamped.
 *
 * The reference vocabulary is the CONTRACT'S map, not a local list, so the registry pattern, this
 * resolver and the authority all name the same two kinds. Anything else returns `null` and the
 * caller REFUSES — it does not fall back to a broader read.
 */
function resolveActSubjectRef(reference: string): ActSubject | null {
  const separator = reference.indexOf("/");
  if (separator <= 0) return null;
  const entityType = ACT_SUBJECT_REFERENCE_KINDS[reference.slice(0, separator)];
  if (entityType === undefined) return null;
  return { entityType, entityId: reference.slice(separator + 1) };
}

async function auditSubject(
  slash: string,
  reference: string,
  tenant: TenantContext,
  deps: HebyReadCommandDeps,
): Promise<HebyReadCommandResult> {
  const subject = resolveActSubjectRef(reference);
  if (!subject) {
    return unavailable(slash, "Recorded acts for one subject", [
      "That is not a subject reference Hebun can address.",
      `Give one of: ${Object.keys(ACT_SUBJECT_REFERENCE_KINDS)
        .map((kind) => `\`${kind}/<uuid>\``)
        .join(", ")}.`,
      "",
      "NOTHING WAS READ. This is not a subject with no history — Hebun never looked one up.",
    ], ACT_HISTORY_PROVENANCE);
  }

  const history = await (deps.readSubjectActHistory ?? observeSubjectActHistory)(tenant, subject);

  if (history.status === "unavailable") {
    return unavailable(slash, "Recorded acts for one subject", [
      history.reason === "persistence-not-configured"
        ? "Durable storage is not configured, so Hebun could not read the record of its own acts."
        : history.reason === "unrecognized-subject"
          ? "That subject could not be addressed, so Hebun did not look it up."
          : "The recorded act history could not be read, and nothing was substituted for it.",
      `Reason: ${history.reason}.`,
      "",
      "UNKNOWN, not empty. Hebun did not establish that nothing was recorded for this subject — it established that it could not look.",
    ], ACT_HISTORY_PROVENANCE);
  }

  const subjectLine = `Subject: ${reference} (${subject.entityType}).`;

  if (history.status === "empty") {
    return ok(slash, "Recorded acts for one subject", [
      subjectLine,
      "",
      ...SUBJECT_ACT_EMPTY_LINES,
      "",
      ...SUBJECT_ACT_CLOSING,
    ], ACT_HISTORY_PROVENANCE);
  }

  const { acts, totalRecordedActs, truncated } = history.page;
  const heading = truncated
    ? `Hebun recorded ${totalRecordedActs} acts for this subject — showing the ${RECORDED_ACT_PAGE_LIMIT} most recent first.`
    : `Hebun recorded ${totalRecordedActs} ${totalRecordedActs === 1 ? "act" : "acts"} for this subject, most recent first.`;

  return ok(slash, "Recorded acts for one subject", [
    subjectLine,
    heading,
    "",
    /*
     * The SAME line shape `/audit` already renders, deliberately. Two spellings of one recorded act
     * would be two vocabularies for one ledger, and the first edit to either would make the tenant
     * view and the subject view disagree about what an act is.
     */
    ...acts.map((act) => {
      const authority = act.authoritySource ?? "no authority source recorded";
      const source = act.source ?? "no source recorded";
      const simulated = act.simulation ? "  [SIMULATED — no real effect occurred]" : "";
      return `  ${act.occurredAt} — ${act.action} on ${act.entityType} — ${act.result} — by ${act.actorType} under ${authority} via ${source}${simulated}`;
    }),
    "",
    ...SUBJECT_ACT_CLOSING,
  ], ACT_HISTORY_PROVENANCE);
}

/** Describe the freshness the overview reports about ITSELF. Never a claim of live polling. */
function freshnessLine(overview: ExecutiveOverviewLike): string {
  const age = overview.freshness.ageSeconds;
  const agePart = typeof age === "number" ? ` (about ${Math.round(age)}s old)` : "";
  return `Freshness: ${overview.freshness.state}${agePart}. Hebun reads this when you ask; it does not poll in the background.`;
}

/** Render overview sections as lines, or state honestly that none are readable. */
function sectionLines(
  overview: ExecutiveOverviewLike,
  sectionIds: readonly string[],
  emptyMessage: string,
): readonly string[] {
  const sections = overview.sections.filter((section) => sectionIds.includes(section.sectionId));
  if (sections.length === 0) return [emptyMessage];
  return sections.map(
    (section) =>
      `${section.label} — health: ${section.health} · ${section.reasonCode} · ${section.recordCount} record${section.recordCount === 1 ? "" : "s"}`,
  );
}

/** Turn resolved sources into lines that PRESERVE each source's own availability and provenance. */
function resolutionLines(resolutions: readonly SourceResolution[]): readonly string[] {
  const lines: string[] = [];
  for (const resolution of resolutions) {
    if (resolution.state === "resolved") {
      lines.push(`${resolution.sourceClass}: ${resolution.items.length} readable item${resolution.items.length === 1 ? "" : "s"}.`);
      for (const item of resolution.items) lines.push(`  ${item.label} — ${item.detail}`);
    } else {
      lines.push(`${resolution.sourceClass}: unavailable — ${resolution.unavailableReason ?? "no connected path."}`);
    }
  }
  return lines;
}

/**
 * Execute a READ command. Fail-closed at every gate: an unauthenticated caller, an unknown command
 * id, or a command that is not a runnable READ is refused without reading anything.
 */
export async function runHebyReadCommand(
  input: HebyReadCommandInput,
  deps: HebyReadCommandDeps,
): Promise<HebyReadCommandResult> {
  assertServerRuntime();

  const tenant = await deps.resolveTenant();
  if (!tenant) return { status: "unauthorized" };

  // The command must exist in the registry, be a READ, and be available. The client's id is a
  // lookup key into a closed set — it can never select behaviour the registry does not declare.
  const command = findHebyCommandById(input.commandId);
  if (!command) return { status: "rejected", reason: "unknown-command" };
  if (command.kind !== "read") return { status: "rejected", reason: "not-a-read-command" };
  if (command.availability !== "available") return { status: "rejected", reason: "not-available" };

  const slash = command.slash;

  switch (command.handler) {
    /* ── HEBY ORGANIZATIONAL ACTION PLANNING ─────────────────────────────
     * Two released, tenant-scoped reads and a pure, rule-based composition. The department argument
     * is a filter over this organization's own register, never a lookup elsewhere.
     */
    case "plan": {
      let scope = input.args.join(" ");
      let preface: readonly string[] = [];
      if (input.phrasing !== undefined) {
        // The message names the department; Organization Authority decides whether it is one.
        const structure = await (deps.readStructure ?? readStructureThroughAuthority)(tenant);
        const resolution = resolvePlanDepartment(scope, structure);
        if (resolution.kind !== "resolved") {
          return unavailable(slash, PLAN_INTENT_TITLE, planClarificationLines(resolution), PLAN_INTENT_PROVENANCE);
        }
        scope = resolution.name;
        preface = [
          `Read your message as an action-planning request for the ${scope} department, a department of this organization. This is the same plan as /plan ${scope}.`,
          "",
        ];
      }
      const [register, availability] = await Promise.all([
        (deps.readWork ?? readWorkRegister)(tenant),
        (deps.readOriginationAvailability ?? ((t: TenantContext) => readOriginationAvailability({ resolveTenant: async () => t })))(tenant),
      ]);
      const plan = composeActionPlan({ scope, register, availability, now: new Date() });
      return plan.tone === "info"
        ? ok(slash, plan.title, [...preface, ...plan.lines], PLAN_PROVENANCE)
        : unavailable(slash, plan.title, [...preface, ...plan.lines], PLAN_PROVENANCE);
    }

    /* ── Context status ───────────────────────────────────────────────── */
    case "status":
    case "refresh": {
      const overview = (deps.readOverview ?? readServerHebyOverview)();
      if (!overview) {
        return unavailable(slash, "Context status", [
          "The Executive Overview read model could not be built, so Heby has no system state to report.",
          "Nothing was substituted for it.",
        ], "No read model was available. Nothing was fabricated.");
      }
      const workspace = resolveHebyWorkspace(input.route);
      const resolved = resolveHebyWorkspaceContext({ workspace, route: input.route });
      const sourceClasses = resolved.sources.map((source) => source.sourceClass as HebySourceClass);
      const resolutions = resolveSources(sourceClasses, overview);
      const verb = command.handler === "refresh" ? "Re-read" : "Read";
      return ok(
        slash,
        `${verb} just now — ${resolved.workspaceLabel}`,
        [
          `Organization health: ${overview.organizationHealth}.`,
          `Critical: ${overview.criticalAlertCount} · Warnings: ${overview.warningCount} · Unavailable: ${overview.unavailableCount}.`,
          freshnessLine(overview),
          "",
          ...resolutionLines(resolutions),
        ],
        OVERVIEW_PROVENANCE,
      );
    }

    /* ── Agents / workflows ───────────────────────────────────────────── */
    case "agents":
    case "workflows": {
      const overview = (deps.readOverview ?? readServerHebyOverview)();
      if (!overview) {
        return unavailable(slash, command.label, [
          "The Executive Overview read model could not be built, so there is nothing to read.",
        ], "No read model was available. Nothing was fabricated.");
      }
      const isAgents = command.handler === "agents";
      const lines = sectionLines(
        overview,
        isAgents ? ["active-agents"] : ["active-workflows"],
        isAgents
          ? "No agent section is readable in the current read models."
          : "No workflow section is readable in the current read models.",
      );
      return ok(
        slash,
        command.label,
        [
          ...lines,
          "",
          isAgents
            ? "This is the agent section of a derived read model. It is not a live execution feed, and it does not mean an agent is running."
            : "This is the workflow section of a derived read model. It describes seeded, non-authoritative workflow state — not live runs.",
        ],
        OVERVIEW_PROVENANCE,
      );
    }

    /* ── Provider / platform ──────────────────────────────────────────── */
    case "providers":
    case "model":
    case "connectivity": {
      const view = await (deps.readProviderOps ?? (() => readProviderOpsView()))();
      const shared = [
        `Provider: ${view.providerLabel}.`,
        `Director permission: ${view.directorControl}.`,
        `Configuration: ${view.configuration}.`,
        `Credential: ${view.credential} (presence only — the value is never read here).`,
        `Model: ${view.model ?? "not configured"}.`,
        `Transport the current configuration would select: ${view.transport}.`,
        `Connectivity: ${view.connectivity} — Hebun performs no live check, so it reports no health.`,
        `Last validation: ${view.lastValidation === null ? "none recorded" : String(view.lastValidation)}.`,
      ];
      const closing =
        command.handler === "connectivity"
          ? "These are four separate facts. Enabled is not configured, configured is not credentialled, and none of them means connected."
          : "Enabled, configured, credentialled and connected are different things, and none of them is asserted beyond what is shown.";
      return ok(
        slash,
        command.handler === "model" ? "Configured model" : command.label,
        [...shared, "", closing],
        "Durable Director control + server configuration. No secret, no health figure, no cost, no latency.",
      );
    }

    /* ── Recorded provider usage (R2F.1) ──────────────────────────────────
     * Reads durable rows and nothing else: no transport is constructed, no provider is
     * contacted, and the Director's connectivity permission is not consulted at all. The kill
     * switch governs FUTURE dispatch; it does not retract usage that already happened, so this
     * command keeps working while Claude is off — which is exactly when somebody is most likely
     * to ask what was used.
     *
     * Every number is labelled RECORDED. Hebun cannot observe what the provider actually
     * charged, and it cannot even observe every call it made: a provider request that succeeded
     * while local persistence failed left no row anywhere. The totals are therefore a floor, and
     * the closing lines say so rather than letting a floor be read as a fact.
     */
    case "performance": {
      /*
       * HEBY-OBSERVED-PERFORMANCE-READ-1 — a composition of released readers (see
       * performance-read.server.ts). Read-only, tenant from the session, no provider, no model.
       */
      const read = await (deps.readPerformance ?? readPerformance)(tenant, { readOrganization: readOrganizationAuthority });
      /* HEBY-PERFORMANCE-COMPARISON-1 — the name is the Organization authority's, for the session's tenant. */
      const title = read.organization.status === "read" ? `Publication performance · ${read.organization.name}` : "Publication performance";
      if (read.status === "unavailable") {
        return unavailable(slash, title, [
          "Hebun could not read this organization's content drafts, so nothing is said about their publications.",
        ], PERFORMANCE_PROVENANCE);
      }
      return ok(slash, title, renderPerformance(read).lines, PERFORMANCE_PROVENANCE);
    }

    case "usage": {
      const read = await (deps.readUsage ?? ((t: TenantContext) => readRecordedProviderUsage(t)))(
        tenant,
      );
      if (read.status === "unavailable") {
        return unavailable(slash, "Recorded provider usage", [
          read.reason === "persistence-not-configured"
            ? "Durable storage is not configured, so no provider usage has ever been recorded to read."
            : "Recorded provider usage could not be read, and nothing was substituted for it.",
          `Reason: ${read.reason}.`,
        ], USAGE_PROVENANCE);
      }

      const { totals, byModel, byDay, unrecordedCalls } = read.usage;
      if (hasNoRecordedUsage(read.usage)) {
        return ok(slash, "Recorded provider usage", [
          "Your organization has no recorded provider usage.",
          "That is the real state, not a read failure — no model request from this organization has been durably recorded, so there is nothing to total.",
          "",
          ...USAGE_CLOSING,
        ], USAGE_PROVENANCE);
      }

      const n = (value: number) => value.toLocaleString("en-US");
      const cost = estimateRecordedCost(byModel);
      const costLeavesOut = cost.unpricedCalls + totals.unknownTokenRows + unrecordedCalls;
      return ok(
        slash,
        "Recorded provider usage",
        [
          `Recorded provider calls: ${n(totals.recordedCalls)}.`,
          `Recorded input tokens: ${n(totals.inputTokens)}.`,
          `Recorded output tokens: ${n(totals.outputTokens)}.`,
          `Recorded tokens in total: ${n(totals.totalTokens)}.`,
          totals.unknownTokenRows === 0
            ? `Calls whose token counts the provider did not fully report: 0. Every recorded call carries both counts.`
            : `Calls whose token counts the provider did not fully report: ${n(totals.unknownTokenRows)}. They are counted here and deliberately left out of the token sums — an unreported count is not a zero.`,
          `Calls allowed out that left no usage record: ${n(unrecordedCalls)}.`,
          `Estimated cost at list prices: ${formatEstimatedUsd(cost.usd)}${costLeavesOut > 0 ? `, leaving out ${n(costLeavesOut)} calls that were not measured or have no known price` : ""}.`,
          "",
          `By model (${byModel.length}):`,
          ...byModel.map(
            (group) =>
              `  ${group.key} — ${n(group.recordedCalls)} call${group.recordedCalls === 1 ? "" : "s"}, ${n(group.totalTokens)} recorded token${group.totalTokens === 1 ? "" : "s"}`,
          ),
          "",
          `Days with recorded usage: ${n(byDay.length)} (most recent: ${byDay[0]?.key ?? "none"}, UTC).`,
          "",
          ...USAGE_CLOSING,
        ],
        USAGE_PROVENANCE,
      );
    }

    /* ── Security posture ─────────────────────────────────────────────── */
    /*
     * ── R7.1.1 · `/audit` — THE RECORDED ACT DRILL-THROUGH ──────────────────
     *
     * THREE OUTCOMES, KEPT APART. `recorded` shows a bounded page; `empty` states an established
     * fact about the organization; `unavailable` says Hebun could not look. Rendering a failed read
     * as an empty history would be Hebun asserting an organizational fact it never established —
     * the exact defect class HEBY-CAP1 removed one layer up.
     *
     * DETERMINISTIC. Every line below is composed from ledger values by this function. No model is
     * consulted, nothing is summarized, nothing is classified, and no act is called suspicious,
     * authorized or successful beyond the `result` the ledger itself stored.
     */
    case "audit": {
      /*
       * ── SUBJECT-ACT-HISTORY-1 · ONE SUBJECT, WHEN ONE IS NAMED ─────────────
       *
       * The subject branch is taken ONLY when an argument is present. `/audit` alone is R7.1.1's
       * command byte for byte, and this is why the branch is first: a subject that fails to
       * resolve must REFUSE, never silently fall through to the tenant-wide history. Falling
       * through would answer a question about one thing with a page about everything, and a reader
       * would have no way to tell which question was answered.
       */
      const subjectRef = (input.args[0] ?? "").trim();
      if (subjectRef.length > 0) {
        return await auditSubject(slash, subjectRef, tenant, deps);
      }

      const history = await (deps.readActHistory ?? observeRecordedActHistory)(tenant);

      if (history.status === "unavailable") {
        return unavailable(slash, "Recorded act history", [
          history.reason === "persistence-not-configured"
            ? "Durable storage is not configured, so Hebun could not read the record of its own acts."
            : "The recorded act history could not be read, and nothing was substituted for it.",
          `Reason: ${history.reason}.`,
          "",
          "UNKNOWN, not empty. Hebun did not establish that nothing was recorded — it established that it could not look.",
        ], ACT_HISTORY_PROVENANCE);
      }

      if (history.status === "empty") {
        return ok(slash, "Recorded act history", [
          "Hebun has recorded no acts for your organization.",
          "That is the real state, not a read failure: the ledger was read and holds nothing for you.",
          "",
          ...ACT_HISTORY_CLOSING,
        ], ACT_HISTORY_PROVENANCE);
      }

      const { acts, totalRecordedActs, truncated } = history.page;
      const shown = acts.length;
      const heading = truncated
        ? `Showing ${shown} of ${totalRecordedActs} recorded acts — the ${RECORDED_ACT_PAGE_LIMIT} most recent first.`
        : `${totalRecordedActs} recorded ${totalRecordedActs === 1 ? "act" : "acts"}, most recent first.`;

      return ok(slash, "Recorded act history", [
        heading,
        "",
        ...acts.map((act) => {
          const authority = act.authoritySource ?? "no authority source recorded";
          const source = act.source ?? "no source recorded";
          const simulated = act.simulation ? "  [SIMULATED — no real effect occurred]" : "";
          return `  ${act.occurredAt} — ${act.action} on ${act.entityType} — ${act.result} — by ${act.actorType} under ${authority} via ${source}${simulated}`;
        }),
        "",
        ...ACT_HISTORY_CLOSING,
      ], ACT_HISTORY_PROVENANCE);
    }

    /*
     * ── E2-2 REPAIRED TWO CLAIMS HERE ────────────────────────────────────────
     *
     * This command reads the same source map the Security Center renders, and it partitioned it
     * into TWO groups — `derived` and everything-else-called-not-connected — with a headline driven
     * by `hasConnectedSecurityFeed()`. Both were true while nothing was connected and both became
     * false the moment the `audit` class was:
     *
     *   the headline would have read "A live security feed is connected", which is exactly the
     *   inference E2-2's `connected` must never license — a bounded read taken for one request is
     *   not a feed, not live, and not continuous monitoring;
     *
     *   the `audit` class would have been listed under "Not connected", because `!== "derived"`
     *   swept it up. That is the same two-branch defect the source cards carried, in a second file.
     *
     * The live-feed denial is now a statement about the classes that WOULD be one — an incident
     * feed, network telemetry, a live policy evaluator — none of which is connected, rather than
     * about whether anything at all is. Both halves are stated, so neither can be read alone.
     *
     *     CONNECTED         != LIVE FEED
     *     REQUEST-TIME READ != REAL-TIME STREAM
     */
    case "security": {
      const sources = listSecuritySources();
      const findings = listSecurityFindings(tenant.tenantId);
      const connected = sources.filter((source) => source.state === "connected");
      const derived = sources.filter((source) => source.state === "derived");
      const notConnected = sources.filter((source) => source.state === "not-connected");
      /* The classes a live feed would arrive through. None is connected, and that is the claim. */
      const liveFeed = sources.filter(
        (source) =>
          (source.sourceClass === "incident-feed" ||
            source.sourceClass === "network" ||
            source.sourceClass === "policy") &&
          source.state !== "not-connected",
      );
      return ok(
        slash,
        "Security posture",
        [
          liveFeed.length > 0
            ? `A live security feed is connected (${liveFeed.map((s) => s.sourceClass).join(", ")}).`
            : "No live security feed is connected. Hebun cannot observe an attack, an intrusion, or a breach.",
          connected.length > 0
            ? `${connected.length} source class is read directly (${connected.map((s) => s.sourceClass).join(", ")}) — a bounded read taken for this request, not a stream.`
            : "No source class is read directly by the Security Center.",
          `Findings: ${findings.length}. Hebun produces no finding it cannot support with evidence, and it never confirms a breach.`,
          "",
          `Connected — read directly (${connected.length}):`,
          ...connected.map((source) => `  ${source.sourceClass} — can show: ${source.canProve} Cannot show: ${source.cannotProve}`),
          "",
          `Derived technical state Hebun CAN read (${derived.length}):`,
          ...derived.map((source) => `  ${source.sourceClass} — can show: ${source.canProve} Cannot show: ${source.cannotProve}`),
          "",
          `Not connected (${notConnected.length}):`,
          ...notConnected.map((source) => `  ${source.sourceClass} — ${source.detail}`),
        ],
        "Security Center source map — a statement about Hebun's own sources, not a threat assessment.",
      );
    }

    /* ── Knowledge (K1) ───────────────────────────────────────────────────
     * A truthful view of the Knowledge the tenant actually holds, plus each Knowledge
     * capability stated SEPARATELY. It never says "Knowledge connected": listing, named-source
     * read and plain-text ingestion are connected, search, semantic retrieval and embeddings are
     * not, and collapsing those into one word would be the lie this command exists to avoid.
     */
    /* ── Knowledge search (KNOWLEDGE-SEARCH-V1) ───────────────────────────
     * The query is TEXT matched against the tenant's own records — never a key, path or URL. The
     * seam keeps its outcomes apart and fails closed on Governance's rejections; this adds
     * Governance's standing per result and fails closed on that too. Nothing is persisted.
     */
    case "search": {
      const query = input.args.join(" ").trim();
      const title = query ? `Knowledge search — “${query}”` : "Knowledge search";
      if (!query) {
        return unavailable(slash, title, [
          "/search needs words to look for. Nothing was read.",
        ], "Local — the command was incomplete, so no read was performed.");
      }

      const result = await searchKnowledge(tenant, { queryText: query }, deps.knowledge);
      switch (result.status) {
        case "unavailable":
          return unavailable(slash, title, [
            `Knowledge could not be searched — ${result.reason}.`,
            result.detail ?? "Nothing was substituted for it.",
            "No result is shown rather than a partial one.",
          ], RETRIEVAL_PROVENANCE);

        case "empty-query":
          return ok(slash, title, [
            `“${query}” has no searchable word in it, so nothing was searched.`,
          ], RETRIEVAL_PROVENANCE);

        case "empty-corpus":
          return ok(slash, title, [
            "Your organization holds no knowledge records, so there is nothing to search. That is the real state, not a read failure.",
          ], RETRIEVAL_PROVENANCE);

        case "no-match":
          return ok(slash, title, [
            `No knowledge record matched “${query}”. Your organization does hold knowledge — none of it shares these words.`,
            ...exclusionLines(result.excluded),
            "",
            ...SEARCH_CLOSING,
            "/knowledge lists everything your organization holds.",
          ], RETRIEVAL_PROVENANCE);

        case "matched": {
          const read = deps.readKnowledgeStandings ?? readKnowledgeGovernanceStandings;
          const standings = await read(tenant, result.candidates.map(({ record }) => record));
          if (standings.status !== "read") {
            return unavailable(slash, title, [
              "Records matched, but Governance's standing for them could not be read, so no result is shown.",
              "A missing answer is never presented as approval.",
            ], RETRIEVAL_PROVENANCE);
          }
          const more = result.truncated || result.diversityPruned > 0;
          return ok(slash, title, [
            `Results: ${result.candidates.length}, best text match first.${more ? " More records matched than are shown — narrow the query to see them." : ""}`,
            ...(result.capability.degradedReason ? [result.capability.degradedReason] : []),
            ...result.candidates.flatMap(({ record }, index) => [
              "",
              `${index + 1}. ${record.factKey} — ${record.title}`,
              `  ${record.domainKey} · ${record.scope} · Knowledge status: ${record.lifecycleStatus ?? "not stated"} · ${record.authorityClass ?? "authority not stated"}`,
              `  ${describeKnowledgeGovernanceStanding(standings.standings[index]!)}`,
              `  “${excerptOf(record.statement)}”`,
              `  Read it: /source ${record.factKey}`,
            ]),
            ...exclusionLines(result.excluded),
            "",
            ...SEARCH_CLOSING,
          ], RETRIEVAL_PROVENANCE);
        }
      }
    }

    /* ── Decision brief (EVIDENCE-DECISION-BRIEF-1) ──────────────────────
     * The `/search` reads, unchanged and in the same order, arranged by `decision-brief.ts`. Every
     * outcome the search keeps apart stays apart; a Governance reading that cannot be answered shows
     * no evidence at all. Nothing is persisted and no model is asked.
     */
    case "brief": {
      const question = input.args.join(" ").trim();
      const title = question ? `Decision brief — “${question}”` : "Decision brief";
      if (!question) {
        return unavailable(slash, title, [
          "/brief needs the question to evaluate. Nothing was read.",
        ], "Local — the command was incomplete, so no read was performed.");
      }
      const result = await searchKnowledge(tenant, { queryText: question }, deps.knowledge);
      switch (result.status) {
        case "unavailable":
          return unavailable(slash, title, [
            `Knowledge could not be read — ${result.reason}.`,
            result.detail ?? "Nothing was substituted for it.",
            "No brief is shown rather than a partial one.",
          ], RETRIEVAL_PROVENANCE);
        case "empty-query":
          return ok(slash, title, [
            `“${question}” has no searchable word in it, so no evidence was read and no brief can be assembled.`,
          ], RETRIEVAL_PROVENANCE);
        case "empty-corpus":
          return ok(slash, title, [
            "Your organization holds no Knowledge records, so there is no organizational evidence to brief from. That is the real state, not a read failure.",
          ], RETRIEVAL_PROVENANCE);
        case "no-match":
          return ok(slash, title, renderDecisionBrief(question, {
            kind: "no-match",
            excluded: result.excluded,
            degradedReason: result.capability.degradedReason,
          }), RETRIEVAL_PROVENANCE);
        case "matched": {
          const records = result.candidates.map(({ record }) => record);
          const read = deps.readKnowledgeStandings ?? readKnowledgeGovernanceStandings;
          const standings = await read(tenant, records);
          if (standings.status !== "read") {
            return unavailable(slash, title, [
              "Records matched, but Governance's standing for them could not be read, so no brief is shown.",
              "A missing answer is never presented as approval.",
            ], RETRIEVAL_PROVENANCE);
          }
          return ok(slash, title, renderDecisionBrief(question, {
            kind: "matched",
            records: records.map((record, index) => {
              const standing = standings.standings[index]!;
              return {
                record,
                confirmed: isGovernanceConfirmed(standing),
                unconfirmedClaim: standing === "unconfirmed",
                standingLine: describeKnowledgeGovernanceStanding(standing),
              };
            }),
            excluded: result.excluded,
            more: result.truncated || result.diversityPruned > 0,
            multipleSourcesOneArea: buildRetrievalEvidence(result, question).multipleRelevantSources,
            degradedReason: result.capability.degradedReason,
          }), RETRIEVAL_PROVENANCE);
        }
      }
    }

    case "knowledge": {
      const report = await readKnowledgeAvailability(tenant, deps.knowledge);
      const connected = report.capabilities.filter((entry) => entry.state === "connected");
      const missing = report.capabilities.filter((entry) => entry.state !== "connected");

      const stateLines: string[] = [];
      if (report.listing.status === "unavailable") {
        stateLines.push(
          `Your organization's knowledge could not be read — ${report.listing.reason}.`,
          report.listing.detail ?? "Nothing was substituted for it.",
        );
      } else {
        const { records, incomplete, truncated } = report.listing;
        stateLines.push(
          records.length === 0
            ? "Your organization holds no knowledge records. That is the real state, not a read failure — nothing is stored, and nothing was invented to fill the gap."
            : `Knowledge records your organization holds: ${records.length}${truncated ? " (showing the first page; more exist)" : ""}.`,
        );
        const standings = await standingsOf(tenant, records, deps);
        records.forEach((record, index) => stateLines.push(...knowledgeRecordLines(record, standings[index]!)));
        if (incomplete.length > 0) {
          stateLines.push(
            "",
            `Facts whose selected content is unreadable: ${incomplete.length}. They are listed apart from readable records rather than merged into them.`,
            ...incomplete.map((stub) => `  ${stub.factKey} — ${stub.domainKey} · ${stub.scope} · ${stub.reason}`),
          );
        }
      }

      return ok(
        slash,
        "Knowledge",
        [
          ...stateLines,
          "",
          `Connected Knowledge capabilities (${connected.length}):`,
          ...connected.map((entry) => `  ${entry.label} — can show: ${entry.canProve} Cannot show: ${entry.cannotProve}`),
          "",
          `Not connected (${missing.length}):`,
          ...missing.map((entry) => `  ${entry.label} — ${entry.authority}`),
          "",
          ...KNOWLEDGE_CLOSING,
        ],
        KNOWLEDGE_PROVENANCE,
      );
    }

    /* ── Named source read (K1) ───────────────────────────────────────────
     * The argument is a LOOKUP KEY into the tenant's own canonical facts — never a path, a URL,
     * or a location. Nothing is opened, fetched, or executed: an unmatched string simply does not
     * resolve. An ambiguous key returns every candidate rather than silently picking one.
     */
    case "source": {
      const name = (input.args[0] ?? "").trim();
      if (!name) {
        return unavailable(slash, "Inspect a source", [
          "/source needs the canonical fact key of the source to read. Nothing was read.",
        ], "Local — the command was incomplete, so no read was performed.");
      }

      const result = await readKnowledgeSourceByName(tenant, name, deps.knowledge);
      switch (result.status) {
        case "found":
          return ok(slash, `Knowledge source — ${result.record.factKey}`, [
            ...knowledgeRecordLines(result.record, (await standingsOf(tenant, [result.record], deps))[0]!),
            "",
            ...KNOWLEDGE_CLOSING,
          ], KNOWLEDGE_PROVENANCE);

        case "ambiguous": {
          const standings = await standingsOf(tenant, result.candidates, deps);
          return ok(slash, `Knowledge source — ${name}`, [
            `“${name}” matches ${result.candidates.length} facts across different domains or scopes, so none was chosen for you.`,
            "",
            ...result.candidates.flatMap((candidate, index) => knowledgeRecordLines(candidate, standings[index]!)),
            "",
            "Name the domain you mean.",
          ], KNOWLEDGE_PROVENANCE);
        }

        case "incomplete":
          return unavailable(slash, `Knowledge source — ${name}`, [
            `The fact “${result.stub.factKey}” exists in ${result.stub.domainKey} · ${result.stub.scope}, but its selected content is unreadable (${result.stub.reason}).`,
            "Its identity is real; its content is not available, and none was substituted.",
          ], KNOWLEDGE_PROVENANCE);

        case "not-found":
          return unavailable(slash, `Knowledge source — ${name}`, [
            `No knowledge source named “${name}” exists for your organization.`,
            "A source belonging to another organization is indistinguishable from one that does not exist — Heby cannot see across that boundary.",
            "",
            ...KNOWLEDGE_CLOSING,
          ], KNOWLEDGE_PROVENANCE);

        default:
          return unavailable(slash, `Knowledge source — ${name}`, [
            `Knowledge could not be read — ${result.reason}.`,
            result.detail ?? "Nothing was substituted for it.",
          ], KNOWLEDGE_PROVENANCE);
      }
    }

    /* ── Conversation history ─────────────────────────────────────────── */
    case "history": {
      const repo = (deps.getConversationRepo ?? resolveConversationRepoOrNull)();
      if (!repo) {
        return unavailable(slash, "Conversation history", [
          "Durable conversation storage is not configured, so nothing is being saved right now.",
        ], "Durable conversation authority — not configured.");
      }
      if (!input.conversationId) {
        return ok(slash, "Conversation history", [
          "This view is not attached to a saved conversation yet. The next message will start one.",
          "Hebun has no cross-conversation browser yet, so Heby can only report the conversation you are in.",
        ], "Durable conversation authority.");
      }
      const scope: ConversationScope = { tenantId: tenant.tenantId, actorId: tenant.userId };
      // Ownership is re-checked by the repository, so a foreign or unknown id simply resolves to
      // nothing rather than exposing another tenant's thread.
      const conversation = await repo.getConversation(scope, input.conversationId);
      if (!conversation) {
        return unavailable(slash, "Conversation history", [
          "That conversation is not available for your account.",
        ], "Durable conversation authority — ownership re-checked server-side.");
      }
      const messages = await repo.listConversationMessages(scope, input.conversationId);
      const fromUser = messages.filter((message) => message.role === "user").length;
      const fromHeby = messages.length - fromUser;
      const modelBacked = messages.filter((message) => message.origin === "model").length;
      return ok(
        slash,
        "Conversation history",
        [
          `Subject: ${conversation.subject ?? "(none recorded)"}.`,
          `Started: ${conversation.createdAt}.`,
          `Messages: ${messages.length} — ${fromUser} from you, ${fromHeby} from Heby.`,
          `Model-generated Heby messages: ${modelBacked}. The rest were answered deterministically.`,
          "",
          "Hebun has no cross-conversation browser yet, so this reports only the conversation you are in.",
        ],
        "Durable conversation authority, scoped to your tenant.",
      );
    }

    default:
      return { status: "rejected", reason: "no-read-handler" };
  }
}
