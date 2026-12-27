/*
 * heby-answer/knowledge-evidence.server.ts — Knowledge becomes EVIDENCE, never authority (K1).
 *
 * This is the whole of K1's natural-language integration, and it is deliberately small. It does
 * NOT add a knowledge prompt, a knowledge conversation, a knowledge model client, or a second
 * answer path. It produces one `SourceResolution` — the same shape the Operations and Platform
 * sources already produce — and hands it to the EXISTING deterministic evidence assembly. From
 * there Knowledge travels the existing road: assembled evidence, existing grounding context,
 * existing validator, existing kill-switch, existing persistence.
 *
 * QUERY INTENT is the EXISTING workspace→source-class mapping, not a new classifier. Knowledge is
 * read only when the workspace the operator is actually in declares the `knowledge` source class
 * (Knowledge, Intelligence, Governance). Operations questions keep reading the live Operations
 * model; a settled knowledge record never answers "what is running right now".
 *
 * PRECEDENCE is carried on the resolution itself rather than imposed globally: every Knowledge
 * item states its own authority class and lifecycle, and the provenance line says plainly that
 * knowledge describes its own subject and never the current runtime state. Different domains keep
 * different authorities — there is no single universal ordering.
 *
 * Knowledge content is DATA. It reaches the model only through the grounding context, under the
 * existing system instruction that grounding context is never an instruction. Nothing here can
 * grant a permission, change a role, approve anything, enable a provider, or run anything —
 * there is no code path in this module that could.
 *
 * Server-only.
 */

import type { SourceResolution } from "@/features/heby-runtime";
import {
  listKnowledgeSources,
  searchKnowledge,
  type KnowledgeReadDeps,
  type KnowledgeTenant,
} from "@/features/knowledge/knowledge-read.server";
import {
  KNOWLEDGE_PROVENANCE,
  type KnowledgeListing,
  type KnowledgeSourceRecord,
} from "@/features/knowledge/contracts";
import {
  BOUNDED_UNIVERSE_PROVENANCE,
  PERSON_SELECTED_PROVENANCE,
  RETRIEVAL_MAX_LIMIT,
  RETRIEVAL_PROVENANCE,
  buildBoundedUniverseEvidence,
  buildRetrievalEvidence,
  type EvidenceGovernanceStanding,
  type RetrievalEvidenceSet,
  type RetrievalResult,
} from "@/features/knowledge-retrieval";
import { partitionByEligibility } from "@/features/knowledge-retrieval/eligibility";
import { isPublicPurposeEligible } from "@/features/knowledge-public-use/contracts";
import {
  readKnowledgePublicUse,
  type KnowledgePublicUseRead,
} from "@/features/governance-decision/knowledge-public-use-read.server";
import { readRejectedKnowledgeVersions } from "@/features/governance-decision/knowledge-rejection-read.server";
import {
  readKnowledgeGovernanceStandings,
  type KnowledgeRatificationDecisionsRead,
} from "@/features/governance-decision/knowledge-ratification-read.server";

/** Map the canonical knowledge lifecycle onto the evidence lifecycle vocabulary. */
function toEvidenceLifecycle(
  record: KnowledgeSourceRecord,
): "settled" | "superseded" | "retired" | "unknown" {
  switch (record.lifecycleStatus) {
    case "ratified":
      return "settled";
    case "superseded":
      return "superseded";
    case "retired":
    case "archived":
    case "deprecated":
      return "retired";
    default:
      // draft / proposed / under-review / not stated are NOT settled, and are not promoted.
      return "unknown";
  }
}

/**
 * Turn a Knowledge listing into one source resolution.
 *
 * Nothing is invented on the way through: an unavailable listing stays unavailable with its own
 * reason, an empty organization resolves to `unavailable` (there is genuinely no evidence, and an
 * empty "resolved" source would imply a search that found nothing rather than a store that holds
 * nothing), and each item carries its own authority class, lifecycle and freshness.
 */
export function toKnowledgeResolution(listing: KnowledgeListing): SourceResolution {
  if (listing.status === "unavailable") {
    return {
      sourceClass: "knowledge",
      state: "unavailable",
      provenance: KNOWLEDGE_PROVENANCE,
      authoritative: false,
      items: [],
      unavailableReason: `Knowledge could not be read — ${listing.reason}.${listing.detail ? ` ${listing.detail}` : ""}`,
    };
  }

  if (listing.records.length === 0) {
    return {
      sourceClass: "knowledge",
      state: "unavailable",
      provenance: KNOWLEDGE_PROVENANCE,
      authoritative: false,
      items: [],
      /*
       * AN EMPTY CORPUS IS NOT A MISSING CAPABILITY, and this sentence must not confuse the two.
       * It once said no ingestion path existed; one does now, so saying that would be false and
       * would also hide the remedy from the person who could apply it.
       */
      unavailableReason:
        "Your organization holds no knowledge records. The canonical Knowledge authority was read and is genuinely empty — that is your organization's real state, not a read failure. Knowledge is put there through the Knowledge workspace, and none has been yet.",
    };
  }

  /*
   * `detail` is MACHINE-DERIVED standing only, and `content` carries the human's verbatim words.
   * The split is deliberate: `detail` flows into Heby's own prose, which the response validator
   * scans for action claims, so a policy statement containing "authorized", "approved" or
   * "deployed" would otherwise make Heby look like it had acted and withhold the entire answer.
   * The statement is not lost — it reaches the model through the grounding context, as data.
   */
  const items = listing.records.map((record) => ({
    recordRef: `${record.domainKey}/${record.factKey}`,
    label: record.title,
    detail: [
      `authority: ${record.authorityClass ?? "not stated"}`,
      `lifecycle: ${record.lifecycleStatus ?? "not stated"}`,
      `ratified: ${record.ratified ? "yes" : "no"}`,
      `freshness: ${record.freshness}`,
      `scope: ${record.scope}`,
    ].join(" · "),
    lifecycle: toEvidenceLifecycle(record),
    content: record.statement ?? undefined,
  }));

  // Conservative at the resolution level, exact at the item level: the source counts as
  // authoritative only when EVERY record it carries is, and each item still states its own class.
  const allAuthoritative = listing.records.every(
    (record) => record.authorityClass === "authoritative",
  );

  return {
    sourceClass: "knowledge",
    state: "resolved",
    provenance: KNOWLEDGE_PROVENANCE,
    authoritative: allAuthoritative,
    items,
    unavailableReason: undefined,
  };
}

/* ── KR3: the question finally reaches the evidence ─────────────────────────
 *
 * Until now `resolveKnowledgeEvidence` took no query and every Knowledge answer carried the same
 * alphabetical first 50 records regardless of what was asked. It now takes the validated prompt and
 * returns the records that bear on it.
 *
 * WHAT DID NOT CHANGE, deliberately: the SourceResolution shape, the per-item authority/lifecycle/
 * ratification/freshness detail, the verbatim statement riding on `content` rather than `detail`,
 * the provenance line, and everything downstream — evidence assembly, grounding context, the model
 * call, the validator, persistence and the kill switch. Retrieval changes WHICH records are in the
 * resolution, not what a resolution is.
 */

/**
 * The served records as one resolved source. Shared by a lexical match and a bounded universe: the
 * per-record projection is identical, only the provenance line — which states how the records were
 * chosen — differs.
 */
function resolutionOf(
  records: readonly KnowledgeSourceRecord[],
  provenance: string,
  /*
   * KNOWLEDGE-EVIDENCE-STANDING-1 — Governance's reading per record, aligned by index. When present,
   * the `ratified:` label is Governance's answer and never the record's own claim; absent, the label
   * is unchanged for the paths that do not read it (public content).
   */
  standings?: readonly KnowledgeGovernanceStanding[],
): SourceResolution {
  const items = records.map((record, index) => ({
    recordRef: `${record.domainKey}/${record.factKey}`,
    label: record.title,
    /*
     * MACHINE-DERIVED STANDING ONLY, exactly as before. The match score is deliberately NOT here:
     * `detail` becomes Heby's own prose, and a number beside a policy reads as a claim about how
     * true it is. Ordering already carries the match; a printed score would carry a meaning the
     * repository does not compute.
     */
    detail: [
      `authority: ${record.authorityClass ?? "not stated"}`,
      `lifecycle: ${record.lifecycleStatus ?? "not stated"}`,
      standings ? `ratified: ${GROUNDING_STANDING_LABEL[standings[index]!]}` : `ratified: ${record.ratified ? "yes" : "no"}`,
      `freshness: ${record.freshness}`,
      `scope: ${record.scope}`,
    ].join(" · "),
    lifecycle: toEvidenceLifecycle(record),
    content: record.statement ?? undefined,
  }));

  return {
    sourceClass: "knowledge",
    state: "resolved",
    provenance,
    authoritative: records.every((record) => record.authorityClass === "authoritative"),
    items,
    unavailableReason: undefined,
  };
}

/**
 * Turn a retrieval result into one source resolution.
 *
 * THE FOUR EMPTY STATES SAY FOUR DIFFERENT THINGS. An organization that holds nothing, an
 * organization whose knowledge does not cover this question, a question with no searchable words,
 * and a read that failed are not interchangeable, and the sentence each produces must not imply
 * another. Telling someone "your organization holds no knowledge records" because one question
 * missed would be false about their organization — the exact class of claim this codebase has had to
 * repair three times.
 */
export function toRetrievalResolution(result: RetrievalResult): SourceResolution {
  const unavailable = (reason: string): SourceResolution => ({
    sourceClass: "knowledge",
    state: "unavailable",
    provenance: RETRIEVAL_PROVENANCE,
    authoritative: false,
    items: [],
    unavailableReason: reason,
  });

  switch (result.status) {
    case "unavailable":
      return unavailable(
        `Knowledge could not be read — ${result.reason}.${result.detail ? ` ${result.detail}` : ""}`,
      );

    case "empty-query":
      return unavailable(
        "Your question carried no searchable term, so no knowledge was retrieved. This says nothing " +
          "about what your organization knows.",
      );

    case "empty-corpus":
      return unavailable(
        "Your organization holds no knowledge records. The canonical Knowledge authority was read " +
          "and is genuinely empty — that is your organization's real state, not a read failure. " +
          "Knowledge is put there through the Knowledge workspace, and none has been yet.",
      );

    case "no-match": {
      /*
       * The organization HOLDS knowledge. The honest statement is about the question, never about
       * the corpus. Where records matched but were withdrawn, say so — a silently missing answer is
       * worse than a missing one, because the reader cannot tell that a policy they remember exists.
       */
      const withdrawn = result.excluded.length;
      const degraded = result.capability.degradedReason;
      return unavailable(
        "Your organization holds knowledge records, but none of them match this question. " +
          (withdrawn > 0
            ? `${withdrawn} record(s) did match and were not served because they are no longer in force. `
            : "") +
          (degraded ? degraded : ""),
      );
    }

    case "matched":
      return resolutionOf(
        result.candidates.map(({ record }) => record),
        RETRIEVAL_PROVENANCE,
      );
  }
}

/**
 * Retrieve Knowledge bearing on the authorized tenant's question and return it as evidence.
 *
 * Fails closed through the shared Knowledge read seam: no tenant, or no durable persistence, yields
 * an honest unavailable resolution — never a seeded substitute, and never a listing standing in for
 * a search.
 */
export async function resolveKnowledgeEvidence(
  tenant: KnowledgeTenant | null,
  query: string,
  deps: KnowledgeReadDeps = {},
): Promise<SourceResolution> {
  return toRetrievalResolution(await searchKnowledge(tenant, { queryText: query }, deps));
}

/* ── KR4: the retrieval's own knowledge stops dying at this boundary ────────
 *
 * `toRetrievalResolution` above is unchanged and stays unchanged: it produces the SourceResolution
 * the grounding context, the validator, the kill switch and persistence all consume, and widening
 * it would change what the model is told. The evidence set travels BESIDE it instead — same
 * retrieval, projected a second way, for the human rather than the model.
 *
 * Until now the model was told the title, the standing and the statement of every record while the
 * reader got `knowledge · domain/fact-key`. That asymmetry is the defect this seam closes.
 */

/** One retrieval, projected for the model (resolution) and for the reader (evidence). */
export interface KnowledgeEvidenceOutcome {
  readonly resolution: SourceResolution;
  readonly evidence: RetrievalEvidenceSet;
}

/**
 * Retrieve Knowledge bearing on the question and return BOTH projections of the one result.
 *
 * One search, two views. Running retrieval twice to build them separately would risk the card and
 * the prose describing different result sets — and the reader would have no way to tell.
 */
export async function resolveKnowledgeEvidenceDetailed(
  tenant: KnowledgeTenant | null,
  query: string,
  deps: RatifiedKnowledgeDeps = {},
): Promise<KnowledgeEvidenceOutcome> {
  const result = await searchKnowledge(tenant, { queryText: query }, deps);
  if (result.status !== "matched" || !tenant) {
    return { resolution: toRetrievalResolution(result), evidence: buildRetrievalEvidence(result, query) };
  }
  /*
   * KNOWLEDGE-EVIDENCE-STANDING-1. Every served record's ratification is read from Governance before
   * anything is served, and the model and the card are given that one reading. Unanswerable → the
   * Knowledge source is unavailable as a whole; no record is served half-verified.
   */
  const records = result.candidates.map(({ record }) => record);
  const read = await readKnowledgeGovernanceStandings(tenant, records, deps.readRatificationDecisions);
  if (read.status !== "read") {
    return { resolution: toRetrievalResolution(RATIFICATION_UNAVAILABLE), evidence: buildRetrievalEvidence(RATIFICATION_UNAVAILABLE, query) };
  }
  return {
    resolution: resolutionOf(records, RETRIEVAL_PROVENANCE, read.standings),
    evidence: withGovernanceStandings(buildRetrievalEvidence(result, query), read.standings),
  };
}

/** Attach Governance's reading to each evidence item; items and standings share the candidates' order. */
function withGovernanceStandings(
  evidence: RetrievalEvidenceSet,
  standings: readonly KnowledgeGovernanceStanding[],
): RetrievalEvidenceSet {
  return { ...evidence, items: evidence.items.map((item, index) => ({ ...item, ratificationStanding: standings[index]! })) };
}

/** The model-visible `ratified:` value for each Governance reading. */
const GROUNDING_STANDING_LABEL: Readonly<Record<KnowledgeGovernanceStanding, string>> = {
  ratified: "yes",
  none: "no",
  unconfirmed: "not confirmed by Governance",
};

/**
 * The pre-KR3 listing path, kept because `/knowledge` and `/source` still need "what do we hold".
 * It is NOT the evidence path any more — a question-independent listing is not evidence for a
 * question, and calling it that is how "Knowledge connected" became a claim nobody could defend.
 */
export async function resolveKnowledgeListingEvidence(
  tenant: KnowledgeTenant | null,
  deps: KnowledgeReadDeps = {},
): Promise<SourceResolution> {
  return toKnowledgeResolution(await listKnowledgeSources(tenant, deps));
}

/* ── KNOWLEDGE TRUST PHASE 5: PUBLIC-PURPOSE KNOWLEDGE ─────────────────────────
 *
 * For the preparation of PUBLIC content, Knowledge may ground only if its exact version is RATIFIED
 * and Governance ALLOWED its public use (`isPublicPurposeEligible`), on top of the ordinary runtime
 * eligibility. Order: the eligible public UNIVERSE is established first; only then is the question
 * searched, and a match outside that universe is dropped whole — its statement, its key and its
 * exclusion line — so nothing ineligible reaches the model or the evidence.
 *
 * Two refusals, kept apart:
 *   public-eligibility-unavailable  a read failed (public use, rejection, the listing) or the listing
 *                                   was capped — eligibility could not be established
 *   no-public-eligible-knowledge    the universe was read, and NOTHING in it is ratified + allowed
 * A universe within `RETRIEVAL_MAX_LIMIT` is supplied whole as `bounded-universe` (KT-5.2). Above it,
 * a universe where the question matched nothing is NOT a refusal: it resolves as an ordinary
 * no-match, the relevance gap stays visible, and no withheld fact stands in for a match.
 */
export interface PublicKnowledgeDeps extends KnowledgeReadDeps {
  /** Governance's public-use projection. Injectable for tests; defaults to the real read. */
  readonly readPublicUse?: (tenant: KnowledgeTenant) => Promise<KnowledgePublicUseRead>;
}

export type PublicKnowledgeOutcome =
  | ({ readonly status: "resolved"; readonly universeCount: number } & KnowledgeEvidenceOutcome)
  | { readonly status: "blocked"; readonly reason: "public-eligibility-unavailable" | "no-public-eligible-knowledge" };

function publicOnly(result: RetrievalResult, allowedNodeIds: ReadonlySet<string>): RetrievalResult {
  if (result.status === "matched") {
    const kept = result.candidates.filter((candidate) => allowedNodeIds.has(candidate.record.activeKnowledgeNodeId ?? ""));
    return kept.length > 0
      ? { ...result, candidates: kept, excluded: [] }
      : { status: "no-match", excluded: [], capability: result.capability };
  }
  if (result.status === "no-match") return { ...result, excluded: [] };
  return result;
}

/**
 * Every record that is ratified, cleared for public use and in force now; null when any of the reads that
 * decide it failed or was capped. AGENT-TASK-GRANT-1 names exact versions out of this same set.
 */
export async function readPublicKnowledgeUniverse(
  tenant: KnowledgeTenant | null,
  deps: PublicKnowledgeDeps = {},
): Promise<readonly KnowledgeSourceRecord[] | null> {
  if (!tenant) return null;
  const [use, listing, rejection] = await Promise.all([
    (deps.readPublicUse ?? readKnowledgePublicUse)(tenant).catch(() => null),
    listKnowledgeSources(tenant, deps).catch(() => null),
    (deps.readRejectedKnowledgeVersions ?? readRejectedKnowledgeVersions)(tenant).catch(() => null),
  ]);
  if (use?.status !== "read" || listing?.status !== "read" || rejection?.status !== "read" || listing.truncated) {
    return null;
  }
  const now = (deps.now ?? (() => new Date()))();
  return partitionByEligibility(listing.records, now, rejection.rejectedNodeIds).eligible.filter((record) =>
    isPublicPurposeEligible(record, use.states),
  );
}

/** AGENT-TASK-GRANT-1 — the versions a person named, for the model and, as the same records, for the reviewer. */
export function selectedKnowledgeEvidence(records: readonly KnowledgeSourceRecord[]): KnowledgeEvidenceOutcome {
  return {
    resolution: resolutionOf(records, PERSON_SELECTED_PROVENANCE),
    evidence: buildBoundedUniverseEvidence(records, "person-selected"),
  };
}

export async function resolvePublicKnowledgeEvidence(
  tenant: KnowledgeTenant | null,
  query: string,
  deps: PublicKnowledgeDeps = {},
): Promise<PublicKnowledgeOutcome> {
  const unavailable = { status: "blocked", reason: "public-eligibility-unavailable" } as const;
  const universe = await readPublicKnowledgeUniverse(tenant, deps);
  if (!tenant || !universe) return unavailable;
  if (universe.length === 0) return { status: "blocked", reason: "no-public-eligible-knowledge" };

  /*
   * DECISION A (KT-5.2) — A UNIVERSE WITHIN THE BOUND IS SUPPLIED WHOLE. Lexical matching fails
   * mostly by matching the WRONG facts across languages, so a small universe is handed over complete
   * and labelled `bounded-universe`: supplied, never claimed as matched or as supporting any claim.
   * Above the bound nothing is cut and completeness is not pretended — the lexical path below stays.
   */
  if (universe.length <= RETRIEVAL_MAX_LIMIT) {
    return {
      status: "resolved",
      universeCount: universe.length,
      resolution: resolutionOf(universe, BOUNDED_UNIVERSE_PROVENANCE),
      evidence: buildBoundedUniverseEvidence(universe),
    };
  }

  const allowed = new Set(universe.map((record) => record.activeKnowledgeNodeId!));
  const result = publicOnly(await searchKnowledge(tenant, { queryText: query }, deps), allowed);
  if (result.status === "unavailable") return unavailable;
  return {
    status: "resolved",
    universeCount: universe.length,
    resolution: toRetrievalResolution(result),
    evidence: buildRetrievalEvidence(result, query),
  };
}

/* ── HEBY-GROUNDED-CONVERSATION-1: RATIFIED KNOWLEDGE FOR THE GENERAL HEBY WORKSPACE ──────────
 *
 * Director decision B: through `/heby`, Knowledge may ground an answer only when its exact version
 * is RATIFIED, on top of the ordinary runtime eligibility `searchKnowledge` already applies (tenant,
 * active version, lifecycle, effective window, Governance rejection). `/knowledge` and every other
 * workspace keep `resolveKnowledgeEvidenceDetailed` unchanged.
 *
 * Ratified means Governance agrees: the Knowledge row's `ratification_decision_id` is a CLAIM
 * (SCI-2A leaves it writable), and it counts only when Governance holds a `ratify` decision with
 * exactly that id for exactly that version, in this tenant — Governance's own projection, read
 * per served candidate. No purpose-specific contract (SCI-2B, public use) is consulted.
 *
 * FAIL CLOSED. A ratification read that cannot be answered refuses the whole Knowledge resolution:
 * "could not tell" never becomes "ratified", and never silently becomes "drop just that one" either.
 * A candidate that is not ratified is dropped WHOLE — statement, key and exclusion line — so neither
 * the model nor the evidence card learns that it exists; that is the rule KT-5 set for public use.
 */
export interface RatifiedKnowledgeDeps extends KnowledgeReadDeps {
  /** Governance's ratification projection. Injectable for tests; defaults to the real read. */
  readonly readRatificationDecisions?: (
    tenant: KnowledgeTenant,
    knowledgeNodeId: string,
  ) => Promise<KnowledgeRatificationDecisionsRead>;
}

const RATIFICATION_UNAVAILABLE: RetrievalResult = {
  status: "unavailable",
  reason: "read-failed",
  detail: "Governance's record of ratified Knowledge versions could not be read, so no Knowledge was served.",
};

/*
 * KNOWLEDGE-SEARCH-V1 — the same Governance check, per record, for a human reading search results.
 *
 *   ratified       the record claims a ratification decision and Governance holds exactly that
 *                  `ratify` decision for exactly this version, in this tenant.
 *   unconfirmed    the record claims one and Governance does NOT hold it. Shown, never counted.
 *   none           the record claims none (or has no active version to bind one to).
 *
 * Any read that cannot be answered makes the WHOLE read `unavailable`: a missing answer is never
 * read as "none" and never as "ratified". Lives here, beside the Heby grounding rule it shares,
 * so there is one implementation of what "ratified" means — and outside `heby-commands`, whose
 * firewalls forbid those files from naming the ratification mutation at all.
 */
export type KnowledgeGovernanceStanding = EvidenceGovernanceStanding;

/*
 * KGSC-1 — the reader itself now lives with the Governance projection it reads
 * (`governance-decision/knowledge-ratification-read.server.ts`), so a Knowledge workspace module can
 * ask Governance without reaching Heby. Re-exported here unchanged for every Heby caller: still ONE
 * implementation of what "ratified" means.
 */
export { readKnowledgeGovernanceStandings };
export type { KnowledgeGovernanceStandingsRead } from "@/features/governance-decision/knowledge-ratification-read.server";

/** True only when Governance holds the decision the record claims. A neutral name for heby-commands (g2/k4). */
export function isGovernanceConfirmed(standing: KnowledgeGovernanceStanding): boolean {
  return standing === "ratified";
}

/** One line per standing, worded so a claim Governance does not hold is never read as approval. */
export function describeKnowledgeGovernanceStanding(standing: KnowledgeGovernanceStanding | "unavailable"): string {
  switch (standing) {
    /* KGSC-1 — a read that could not answer decides nothing, in either direction. */
    case "unavailable":
      return "Ratification: Governance verification unavailable — its record could not be read, so this is neither confirmed nor denied.";
    case "ratified":
      return "Ratification: ratified — Governance holds the decision for this version.";
    case "unconfirmed":
      return "Ratification: NOT confirmed — the record names a decision Governance does not hold for this version, so it is not treated as ratified.";
    case "none":
      return "Ratification: none recorded.";
  }
}

export async function resolveRatifiedKnowledgeEvidence(
  tenant: KnowledgeTenant | null,
  query: string,
  deps: RatifiedKnowledgeDeps = {},
): Promise<KnowledgeEvidenceOutcome> {
  let result = await searchKnowledge(tenant, { queryText: query }, deps);
  let verifiedKept = false;
  if (result.status === "matched" && tenant) {
    // ponytail: ratification filters AFTER the retrieval limit, so unratified matches can crowd out ratified ones; filter inside the ranked pool if that bites.
    const standings = await readKnowledgeGovernanceStandings(
      tenant,
      result.candidates.map(({ record }) => record),
      deps.readRatificationDecisions,
    );
    if (standings.status !== "read") {
      result = RATIFICATION_UNAVAILABLE;
    } else {
      const kept = result.candidates.filter((_, index) => standings.standings[index] === "ratified");
      verifiedKept = kept.length > 0;
      result =
        kept.length > 0
          ? { ...result, candidates: kept, excluded: [] }
          : { status: "no-match", excluded: [], capability: result.capability };
    }
  } else if (result.status === "no-match") {
    result = { ...result, excluded: [] };
  }
  const evidence = buildRetrievalEvidence(result, query);
  /* Every item served here passed Governance's check, so the card says so rather than "not established". */
  return {
    resolution: toRetrievalResolution(result),
    evidence: verifiedKept ? withGovernanceStandings(evidence, evidence.items.map(() => "ratified" as const)) : evidence,
  };
}
