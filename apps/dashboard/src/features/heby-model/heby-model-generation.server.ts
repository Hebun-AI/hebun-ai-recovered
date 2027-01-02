/*
 * heby-model/heby-model-generation.server.ts — the server-only generation entry.
 *
 * This is the one place model generation is orchestrated. It resolves server-only
 * configuration, evaluates availability, and — only when AVAILABLE and an explicit
 * transport is injected — runs the Claude client. By default (no transport) it
 * returns an honest `unavailable` outcome; it can never silently reach a live
 * provider. Live invocation is impossible without an explicitly injected transport,
 * and R2B injects only a no-network fake in tests.
 *
 * It does NOT own the request boundary (R2C), persistence (R2D), or any UI. It
 * never trusts a client-supplied tenant id — `request.tenantId`, when present, is
 * expected to have come from the authoritative R1 server-side TenantContext.
 */

import {
  unavailableStatusFor,
  type ModelAdapterStatus,
  type ModelAvailabilityState,
  type ModelGenerationRequest,
  type ModelGenerationResult,
} from "@/features/heby-runtime";
import {
  resolveModelConnectivityConfig,
  type ModelConnectivityConfig,
} from "./model-connectivity-environment.server";
import { evaluateModelAvailability } from "./model-availability";
import { createClaudeModelClient } from "./claude-model-client";
import type { ClaudeTransport, ClaudeTransportResponse } from "./claude-transport";
import { MODEL_DISPATCH_FACTS, ModelConnectivityError, modelFailureLogLine } from "./model-error";
import { anthropicCredentialOf, isAnthropicMessagesEgress, prepayLiveDispatch } from "@/features/heby-model-live/claude-http-transport.server";
import { liveBudgetExhaustedError } from "@/features/heby-model-live/live-spend-budget.server";
import { admitAiDispatch, type AdmitAiDispatch } from "@/features/ai-dispatch-cap/ai-dispatch-safety-cap.server";
import { isHebunInstruction } from "@/features/heby-runtime/instruction-channel";
import { resolveClaudeDirectorEnabled } from "@/features/heby-provider-ops/provider-connectivity-control.server";
import {
  authorizeExternalAiDisclosure,
  sameDisclosureDecision,
  externalAiDisclosureEvidence,
  type AuthorizeExternalAiDisclosure,
  type ExternalAiDisclosureDeclaration,
  type ExternalAiDisclosureEvidence,
} from "@/features/external-ai-data-use/authorize-external-ai-disclosure.server";
import type { DataClass } from "@/features/external-ai-data-use/contracts";
import {
  recordExternalAiDisclosureDecision,
  type RecordExternalAiDisclosureDecision,
} from "@/features/governance-audit/external-ai-disclosure-audit.server";
import {
  recordModelCallUsage,
  type ModelCallUsageEvidence,
  type RecordModelCallUsage,
} from "@/features/governance-audit/model-call-usage-audit.server";
import {
  checkTenantIdentityAddresses,
  identityAddressRefusalLogLine,
  type CheckIdentityAddresses,
} from "@/features/auth-runtime/identity-address-guard.server";
import { textOf } from "@/features/auth-runtime/identity-address-match";
import { readDurableAgentLivenessForShareWithin } from "@/features/agent-identity/read-durable-agent-identity.server";
import { readEffectiveAgentMandateForRuntime } from "@/features/agent-mandate/read-agent-mandate.server";
import type { ControlPlaneDatabase } from "@/db/client.server";
import { taskGrantAdmits, worstCaseCostMicroUsd } from "@/features/agent-task-grant/task-grant-gate.server";

export interface HebyModelGenerationDeps {
  /** Config source. Defaults to process.env (server-only). */
  readonly env?: Readonly<Record<string, string | undefined>>;
  /**
   * The live/test transport. ABSENT BY DEFAULT — its absence forces a closed,
   * `TRANSPORT_UNAVAILABLE` outcome, so nothing reaches a provider unless a caller
   * explicitly injects a transport (a no-network fake in R2B).
   */
  readonly transport?: ClaudeTransport;
  /*
   * EXTERNAL-AI-DATA-USE-B2 — what this request discloses, declared by the caller that built it:
   * the tenant from its authenticated context, the purpose, and every data class by the authority
   * that owns it. ABSENT means undeclared, and an undeclared request is refused before the client
   * is built. Every path to the Claude transport passes through here, so this is where it holds.
   */
  readonly disclosure?: ExternalAiDisclosureDeclaration;
  /** Injectable for tests only; defaults to the released three-authority gate. */
  readonly authorizeDisclosure?: AuthorizeExternalAiDisclosure;
  /** Injectable for tests only; defaults to the R2E Claude control's own fail-closed reader. */
  readonly resolveOperatorEnabled?: () => Promise<boolean>;
  /** APF-5. Injectable for tests only; defaults to the released audit writer. */
  readonly recordDisclosure?: RecordExternalAiDisclosureDecision;
  /** TD-11. Injectable for tests only; defaults to the released usage writer. */
  readonly recordUsage?: RecordModelCallUsage;
  /** AP-3. Injectable for tests only; defaults to the persistent tenant AI dispatch safety cap. */
  readonly admitDispatch?: AdmitAiDispatch;
  /**
   * AR1-LAST-MOMENT-1. The caller's own standing authority for this call, asked inside the transaction that
   * admits it: a schedule withdrawn while the call waited its turn sends nothing. Absent: a person asked.
   */
  readonly stillAuthorized?: (db: ControlPlaneDatabase) => Promise<boolean>;
  /*
   * HEBY-GROUNDED-CONVERSATION-1 — the caller's MODEL-FACING PROJECTION, re-run for the classes the
   * decision actually authorized. Consulted only when the declaration names optional classes and the
   * decision is `authorized`; the request's own evidence (optional classes withheld) is sent
   * otherwise. The projection stays the only thing that writes a grounding line; this seam only hands
   * it the authority's answer.
   */
  readonly projectAuthorizedEvidence?: (authorizedDataClasses: readonly DataClass[]) => readonly string[];
  /** P0. Injectable for tests only; defaults to Identity's tenant-scoped, fail-closed address check. */
  readonly checkIdentityAddresses?: CheckIdentityAddresses;
}

export type HebyModelOutcome =
  | {
      readonly status: "unavailable";
      readonly state: Exclude<ModelAvailabilityState, "AVAILABLE">;
      /** The honest closed status for the UI. */
      readonly modelStatus: ModelAdapterStatus;
    }
  | {
      readonly status: "generated";
      readonly result: ModelGenerationResult;
    };

function assertServerRuntime(): void {
  if (typeof window !== "undefined") {
    throw new Error("Heby model generation is server-only.");
  }
}

function unavailable(
  state: Exclude<ModelAvailabilityState, "AVAILABLE">,
): HebyModelOutcome {
  // Non-AVAILABLE states always map to a concrete closed status.
  const modelStatus = unavailableStatusFor(state);
  if (!modelStatus) {
    // Unreachable: only AVAILABLE returns null. Fail closed defensively.
    throw new ModelConnectivityError("transport-unavailable");
  }
  return { status: "unavailable", state, modelStatus };
}

const mandateStillInForce = async (db: ControlPlaneDatabase, tenantId: string, agentId: string, mandateId: string): Promise<boolean> => {
  const now = await readEffectiveAgentMandateForRuntime(tenantId, agentId, { getDb: () => db });
  return now.status === "known" && now.mandate?.mandateId === mandateId;
};

/** A stalled database must not hold back a paid answer. */
const USAGE_RECORD_TIMEOUT_MS = 3_000;

const tokenCount = (value: number | undefined): number | null =>
  value !== undefined && Number.isSafeInteger(value) && value >= 0 ? value : null;

/** TD-11 — what an admitted live call consumed, whether or not its answer was usable. Pure. */
function modelCallUsage(
  evidence: ExternalAiDisclosureEvidence,
  provider: string,
  sent: ModelGenerationRequest,
  response: ClaudeTransportResponse | undefined,
  error: unknown,
): ModelCallUsageEvidence {
  const code = error === undefined ? null : error instanceof ModelConnectivityError ? error.code : "unknown-provider-error";
  const usage = response?.usage;
  const chars = (texts: readonly string[]) => texts.reduce((total, text) => total + text.length, 0);
  return {
    tenantId: evidence.tenantId,
    actorUserId: evidence.actorUserId,
    correlationId: evidence.correlationId,
    provider,
    modelId: response?.model || evidence.modelId,
    purpose: evidence.purpose,
    outcome: response
      ? code === null ? "answered" : "rejected"
      : code !== null && MODEL_DISPATCH_FACTS[code] === "not-sent" ? "not-sent" : "failed",
    failureCode: code,
    inputTokens: tokenCount(usage?.inputTokens),
    outputTokens: tokenCount(usage?.outputTokens),
    cacheWriteTokens: tokenCount(usage?.cacheWriteTokens),
    cacheReadTokens: tokenCount(usage?.cacheReadTokens),
    webSearches: tokenCount(usage?.webSearches),
    sentChars: {
      instructions: sent.systemInstructions.length,
      grounding: chars(sent.evidence),
      material: chars(sent.material ?? []),
      history: chars((sent.history ?? []).map((turn) => turn.content)),
      prompt: sent.userPrompt.length,
    },
    ...(evidence.taskGrant
      ? { taskGrant: { grantId: evidence.taskGrant.grantId, workItemId: evidence.taskGrant.workItemId, agentId: evidence.taskGrant.agentId } }
      : {}),
  };
}

/**
 * Attempt a read-only model generation. Fail-closed at every gate. Returns a
 * validated `generated` result only when connectivity is AVAILABLE and the
 * injected transport succeeds and passes validation; otherwise an honest
 * `unavailable` outcome (never a fabricated answer).
 */
export async function generateHebyModelAnswer(
  request: ModelGenerationRequest,
  deps: HebyModelGenerationDeps = {},
): Promise<HebyModelOutcome> {
  assertServerRuntime();

  const config: ModelConnectivityConfig = resolveModelConnectivityConfig(
    deps.env ?? process.env,
  );
  const transportPresent = Boolean(deps.transport);
  const state = evaluateModelAvailability(config, { transportPresent });

  if (state !== "AVAILABLE") {
    return unavailable(state);
  }

  /*
   * R2G — THE BOUND IS A CEILING, NOT A SUGGESTION.
   *
   * A caller may ask for LESS than the deployment allows; it may never ask for more. Without
   * the `Math.min` a caller could pass a large `maxOutputTokens` and bypass the configured
   * bound entirely, leaving the live transport's own check as the only thing between a
   * request and real external spend. Two guards are correct here; one of them being the
   * last one before the wire is not.
   *
   * `|| config.maxOutputTokens` keeps the released meaning of 0/absent: "use the deployment's
   * bound". `answerHebyModelRequest` sends exactly that.
   */
  const maxOutputTokens = Math.min(request.maxOutputTokens || config.maxOutputTokens, config.maxOutputTokens);

  /*
   * B2 — NO DISCLOSURE WITHOUT ALL THREE AUTHORITIES. Whenever the transport is real Anthropic
   * egress, checked after the deployment could send at all and before the client exists, so a
   * refusal can never reach the network. A request whose tenant differs from the declaration's is
   * refused rather than trusted. A fake transport discloses nothing and is not gated.
   */
  let authorizedEvidence: readonly string[] | undefined;
  let admitted: ExternalAiDisclosureEvidence | undefined;
  /* ponytail: keyed on the live transport's egress mark; a wrapper that drops the mark would skip the gate — wrap inside the transport, never around it. */
  if (isAnthropicMessagesEgress(deps.transport)) {
    /*
     * SCI-1 — INSTRUCTION AUTHORITY IS HEBUN'S ALONE. The instruction channel must be exactly a value
     * Hebun minted (`instruction-channel.ts`), checked by identity before EAI is even asked: data that
     * EAI would authorize for disclosure is still not authorized as instruction. A fake transport
     * sends nothing and is not gated, exactly as the disclosure gate below.
     */
    if (!isHebunInstruction(request.systemInstructions)) {
      return unavailable("INSTRUCTION_CHANNEL_REFUSED");
    }
    const declaration = deps.disclosure ?? null;
    /*
     * P6-3 — A WEB SEARCH IS ITS OWN DISCLOSURE. The tool sends model-derived queries to a third-party
     * search index, so a request carrying it must declare `web-search` as a REQUIRED class: the composer
     * then authorizes it only if this tenant granted research × web-search and a platform cell allows
     * it. Undeclared, or declared only as optional, the request is refused before any decision is asked.
     */
    if (
      request.webSearch &&
      (!declaration?.dataClasses.includes("web-search") || declaration.optionalDataClasses?.includes("web-search"))
    ) {
      return unavailable("DATA_USE_NOT_AUTHORIZED");
    }
    const tenantMismatch =
      declaration !== null && request.tenantId !== undefined && request.tenantId !== declaration.tenantId;
    /*
     * APF-5 — THE MODEL CHECKED IS THE MODEL SENT. `config.modelId` was resolved once, above; the
     * gate is handed it, and `client.generate` below sends the same value. Nothing re-reads it.
     */
    const modelId = config.modelId!;
    /*
     * P5 BYOK B6 — THE ACCOUNT CHECKED IS THE ACCOUNT THAT SENDS. A tenant-key transport is judged
     * against that tenant's own attested account; the platform transport against the platform's.
     */
    const credential = anthropicCredentialOf(deps.transport);
    const accountRef = credential?.source === "tenant" ? credential.accountRef : undefined;
    const authorize: AuthorizeExternalAiDisclosure = deps.authorizeDisclosure ?? ((d, o, m, a, r) => authorizeExternalAiDisclosure(d, o, m, r ?? {}, a));
    const operatorEnabled = tenantMismatch ? null : await (deps.resolveOperatorEnabled ?? resolveClaudeDirectorEnabled)().catch(() => null);
    const decision = tenantMismatch ? null : await authorize(declaration, operatorEnabled, modelId, accountRef);
    /*
     * APF-5 — DECISION → EVIDENCE → TRANSPORT. The decision is recorded as the authority made it. An
     * authorized decision that cannot be recorded is not sent. A refusal stays a refusal whether or
     * not its record lands (best effort, as no act follows it).
     */
    const record = deps.recordDisclosure ?? ((e) => recordExternalAiDisclosureDecision(e));
    const evidence =
      decision && declaration ? externalAiDisclosureEvidence(declaration, decision, modelId, request.correlationId, accountRef) : null;
    if (decision?.disposition !== "authorized" || !evidence) {
      if (evidence) await record(evidence).catch(() => false);
      return unavailable("DATA_USE_NOT_AUTHORIZED");
    }
    /* P6-3 — defence in depth: a decision that did not authorize `web-search` never carries the tool. */
    if (request.webSearch && !decision.authorizedDataClasses.includes("web-search")) {
      return unavailable("DATA_USE_NOT_AUTHORIZED");
    }
    if (declaration!.optionalDataClasses?.length && deps.projectAuthorizedEvidence) {
      authorizedEvidence = deps.projectAuthorizedEvidence(decision.authorizedDataClasses);
    }
    /*
     * P0 — NO IDENTITY ADDRESS LEAVES. The exact content the client is about to be handed is checked
     * for the e-mail addresses of this organization's people, BEFORE admission: a refusal charges no
     * cap, writes no disclosure evidence and never reaches the network. No exemption for text the
     * user typed. A check that cannot run refuses. The log line carries a count, never an address.
     */
    const identity = await (deps.checkIdentityAddresses ?? checkTenantIdentityAddresses)(
      evidence.tenantId,
      textOf({ ...request, ...(authorizedEvidence ? { evidence: authorizedEvidence } : {}) }),
    );
    if (identity.status !== "clear") {
      console.warn(identityAddressRefusalLogLine(identity));
      return unavailable("DATA_USE_NOT_AUTHORIZED");
    }
    /*
     * AGENT-TASK-GRANT-1 — A GRANTED TASK IS ALSO CHARGED TO ITS GRANT, inside the same locked transaction:
     * the grant is read again, its calls and worst-case cost are counted from the rows this transaction
     * adds to, and the row below carries this call's charge. A request with no computable price is refused.
     */
    const { taskGrant } = declaration!;
    const reservedCostMicroUsd = taskGrant
      ? worstCaseCostMicroUsd({ ...request, ...(authorizedEvidence ? { evidence: authorizedEvidence } : {}) }, modelId, maxOutputTokens)
      : null;
    if (taskGrant && reservedCostMicroUsd === null) return unavailable("TASK_GRANT_EXHAUSTED");
    const charged: ExternalAiDisclosureEvidence = evidence.taskGrant
      ? { ...evidence, taskGrant: { ...evidence.taskGrant, reservedCostMicroUsd: reservedCostMicroUsd! } }
      : evidence;
    /* AGENT-REVOCATION-1 — a granted task acts for the grant's agent even where the caller named none. */
    const actingAgent = declaration!.actingAgent;
    const actingAgentId = actingAgent?.agentId ?? taskGrant?.agentId;
    if (actingAgent && taskGrant && actingAgent.agentId !== taskGrant.agentId) return unavailable("AGENT_NOT_IN_SERVICE");
    /* Work only an agent does is refused when nobody says which agent: there is no service to ask about. */
    const agentsWork = declaration!.purpose === "agent-origination" || declaration!.purpose === "research" || declaration!.dataClasses.includes("agent-mandate");
    if (agentsWork && !actingAgentId) return unavailable("AGENT_NOT_IN_SERVICE");
    let agentRefused = false;
    let grantRefused = false;
    let budgetRefused = false;
    /*
     * AP-3 — DECISION → CAP + PROCESS BUDGET → EVIDENCE → TRANSPORT, as ONE admission.
     *
     * The persistent tenant cap counts authorized evidence, so the evidence row IS the charge. It is
     * written inside the cap's locked transaction, only after the cap admits AND this transport's
     * process-budget unit is granted (`prepayLiveDispatch` takes the unit now; the send then uses it
     * instead of taking a second). Cap reached ⇒ budget untouched, no evidence, refusal audited.
     * Budget exhausted ⇒ no evidence, cap not charged, the same error the transport always raised.
     */
    const admission = await (deps.admitDispatch ?? admitAiDispatch)({
      tenantId: evidence.tenantId,
      dispatchClass: "model",
      /* P5-4 (D3) — a call on this tenant's own verified key is not charged to its plan quota. */
      credentialSource: credential?.source === "tenant" ? "tenant" : "platform",
      actorUserId: evidence.actorUserId,
      correlationId: evidence.correlationId,
      /* The process budget is shared by every tenant, so a call its grant refuses must not take a unit: a
         granted call asks its grant first and pays inside the commit, under the same lock. An agent's call
         likewise asks first whether the agent is in service. */
      prepay: actingAgentId ? undefined : () => prepayLiveDispatch(deps.transport),
      commit: async (db) => {
        if (
          actingAgentId &&
          ((await readDurableAgentLivenessForShareWithin(db, evidence.tenantId, actingAgentId, actingAgent?.serviceVersion)) !== "in-service" ||
            /* The lock above also holds a mandate change until this commits. */
            (actingAgent?.mandateId !== undefined && !(await mandateStillInForce(db, evidence.tenantId, actingAgentId, actingAgent.mandateId))))
        ) {
          agentRefused = true;
          throw new Error("The agent this call works for is not in service.");
        }
        if (taskGrant && !(await taskGrantAdmits(db, evidence.tenantId, taskGrant, reservedCostMicroUsd!))) {
          grantRefused = true;
          throw new Error("The task data grant does not admit this call.");
        }
        /* AR1-LAST-MOMENT-1 — this transaction may have queued, so what allowed the call is asked once more, last. */
        if (deps.stillAuthorized && !(await deps.stillAuthorized(db))) {
          throw new Error("The standing authority for this call is no longer in force.");
        }
        if (!sameDisclosureDecision(decision, await authorize(declaration, operatorEnabled, modelId, accountRef, { getDb: () => db }))) {
          throw new Error("The data-use decision this call was prepared under is no longer in force.");
        }
        if (actingAgentId && !prepayLiveDispatch(deps.transport)) {
          budgetRefused = true;
          throw new Error("The process budget does not admit this call.");
        }
        if (!(await record(charged, { getDb: () => db }).catch(() => false))) {
          throw new Error("The disclosure evidence could not be recorded.");
        }
      },
    }, { env: deps.env });
    if (admission.status === "refused") {
      if (admission.reason === "dispatch-safety-cap-reached") return unavailable("DISPATCH_SAFETY_CAP_REACHED");
      if (agentRefused) return unavailable("AGENT_NOT_IN_SERVICE");
      if (admission.reason === "process-budget-exhausted" || budgetRefused) throw liveBudgetExhaustedError();
      if (grantRefused) return unavailable("TASK_GRANT_EXHAUSTED");
      /* The authorized decision could not be recorded: not sent, exactly as APF-5 released. */
      return unavailable("DATA_USE_NOT_AUTHORIZED");
    }
    admitted = charged;
  }

  /*
   * TD-11 — THE RESPONSE IS KEPT BEFORE IT IS JUDGED. The client validates after the provider has been
   * paid, so a rejected answer used to lose its tokens. This wrapper sits after the data-use gate and
   * decides nothing: it forwards one send and remembers what came back.
   */
  let response: ClaudeTransportResponse | undefined;
  const transport = deps.transport!;
  const client = createClaudeModelClient({
    provider: config.provider!,
    transport: { send: async (sent) => (response = await transport.send(sent)) },
  });
  const outgoing: ModelGenerationRequest = { ...request, ...(authorizedEvidence ? { evidence: authorizedEvidence } : {}) };
  /* Best effort: an answer is not withheld because its usage row failed; the call then shows as not measured. */
  const recordUsage = async (error?: unknown): Promise<void> => {
    if (!admitted) return;
    const usage = modelCallUsage(admitted, config.provider!, outgoing, response, error);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const kept = await Promise.race([
      (deps.recordUsage ?? recordModelCallUsage)(usage).catch(() => false),
      new Promise<false>((resolve) => { timer = setTimeout(() => resolve(false), USAGE_RECORD_TIMEOUT_MS); }),
    ]);
    clearTimeout(timer);
    if (!kept) console.warn(JSON.stringify({ event: "model-call-usage-not-recorded", outcome: usage.outcome }));
  };
  const generation = client.generate({
    ...outgoing,
    // The model id is authoritative from server config, not from the request.
    modelId: config.modelId!,
    maxOutputTokens,
  });
  try {
    const result = await generation;
    await recordUsage();
    return { status: "generated", result };
  } catch (error) {
    await recordUsage(error);
    /* AI-FAILURE-TRUTH-1 — the live transport itself logs nothing; its one failure line is written here. */
    if (isAnthropicMessagesEgress(deps.transport) && error instanceof ModelConnectivityError) {
      console.warn(modelFailureLogLine(error.code));
    }
    throw error;
  }
}
