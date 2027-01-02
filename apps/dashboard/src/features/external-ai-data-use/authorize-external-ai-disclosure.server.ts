/*
 * external-ai-data-use/authorize-external-ai-disclosure.server.ts — MAY THIS REQUEST CROSS TO
 * ANTHROPIC? (EXTERNAL-AI-DATA-USE-B2)
 *
 * The runtime reading of the three authorities, and nothing more. It reads the processor
 * attestation in force and this tenant's effective authorization through the released readers,
 * takes the R2E Claude control as the CALLER read it (this authority reaches no R2E module), and
 * hands all of it to the released pure composer with the RECORDED platform policy. It decides nothing itself, writes nothing and caches
 * nothing; every read failure is `unavailable`, and anything but `authorized` is a refusal.
 *
 * ── WHO DECLARES WHAT ───────────────────────────────────────────────────────
 *
 * The caller declares the tenant (from its authenticated TenantContext), the purpose and the data
 * classes it is about to send, each class named by the AUTHORITY THAT OWNS the data — never by a
 * guess at its sensitivity. A declaration is not authority: the composer requires every declared
 * class to be platform-ALLOWED, inside the attestation's bounds and authorized by this tenant.
 *
 * ── THE ACCOUNT IS CONFIGURATION, NOT A VERIFIED FACT ───────────────────────
 *
 * `CONFIGURED_ANTHROPIC_ACCOUNT_REF` is the account the reviewed B1B record found the deployment's
 * key in. That the production credential belongs to it is ATTESTED, not verified, and this constant
 * does not upgrade it. A different account would find no attestation and no tenant lineage, and
 * refuse.
 *
 * ── TIME OF CHECK ───────────────────────────────────────────────────────────
 *
 * Read before dispatch, and read again by the generator as the last question inside the transaction
 * that admits the call (AR1-LAST-MOMENT-1), because that transaction may have waited in the
 * organization's queue. Every authority here is append-only — a withdrawal or a new attestation
 * revision is a new row — so a change committed before the second read stops the request, and one
 * committed after it is read by the next. No lock is taken.
 *
 * Server-only.
 */
import { composeExternalAiDisclosure, type DisclosureDecision } from "./compose-external-ai-disclosure";
import { isDataClass, isPurpose, type DataClass, type Purpose } from "./contracts";
import { RECORDED_PLATFORM_DISCLOSURE_POLICY } from "./platform-disclosure-policy";
import { readLatestProcessorAttestation, type ProcessorAttestationReadDeps } from "./read-processor-attestations.server";
import { readEffectiveTenantExternalAiDataUse } from "./read-tenant-external-ai-data-use.server";
import type { TaskGrantRecord, TaskGrantRef } from "@/features/agent-task-grant/contracts";
import { readTaskGrantInForce } from "@/features/agent-task-grant/read-task-grant.server";

export const ANTHROPIC_MESSAGES_SCOPE = "anthropic/messages" as const;
export const CONFIGURED_ANTHROPIC_ACCOUNT_REF = "14ea4a95-7d92-4844-8aca-5de14968a87d";

export interface ExternalAiDisclosureDeclaration {
  /** From the caller's authenticated TenantContext. Never from a client, a prompt or a model. */
  readonly tenantId: string;
  readonly purpose: Purpose;
  /** Every class the request carries. All are REQUIRED: one unauthorized class refuses the request. */
  readonly dataClasses: readonly DataClass[];
  /**
   * HEBY-GROUNDED-CONVERSATION-1. Classes the request carries only where every authority permits
   * them — the released composer's `optionalDataClasses`. Never required, never widening: a class
   * not authorized is withheld by the caller's projection and the request still goes.
   */
  readonly optionalDataClasses?: readonly DataClass[];
  /**
   * APF-5. The authenticated human whose request causes this disclosure, from the same TenantContext.
   * Never read to DECIDE anything — it is only who the decision's audit evidence is attributed to.
   */
  readonly actorUserId: string;
  /**
   * AGENT-TASK-GRANT-1. The task data grant this request runs under, named by the server seam that resolved
   * it. A lookup key: the grant is read again here. Named, it is REQUIRED — a request whose grant is not in
   * force is refused whatever the organization authorized. In force, it adds one thing to the organization's
   * own scopes: the agent's role (assistance × agent-mandate), and only when the grant includes it.
   */
  readonly taskGrant?: TaskGrantRef;
  /**
   * AGENT-REVOCATION-1. The agent this request does work FOR, as the server resolved it, and the service it was
   * resolved under. Read again, under lock, right before the request leaves: an agent out of service sends
   * nothing, and neither does one whose mandate is no longer the one named here. Decides nothing about which data may travel.
   */
  readonly actingAgent?: { readonly agentId: string; readonly serviceVersion: number; readonly mandateId?: string };
}

export type AuthorizeExternalAiDisclosure = (
  declaration: ExternalAiDisclosureDeclaration | null,
  /** The R2E Claude control as its own reader answered; `null` when it could not be read. */
  operatorEnabled: boolean | null,
  /** APF-5. The model that WILL be sent: the generator's resolved value, never re-read. */
  modelId: string,
  /** P5 BYOK B6 — the account the sending credential belongs to. Absent: the platform account. */
  accountRef?: string,
  /** AR1-LAST-MOMENT-1 — the admitting transaction's own connection, when asked again inside it. */
  reader?: ProcessorAttestationReadDeps,
) => Promise<DisclosureDecision>;

/** Is this still the decision a request was prepared under? A new revision is another decision, also when it allows the same. */
export function sameDisclosureDecision(a: DisclosureDecision, b: DisclosureDecision): boolean {
  return (
    a.disposition === b.disposition &&
    a.attestationId === b.attestationId &&
    a.authorizationId === b.authorizationId &&
    [...a.authorizedDataClasses].sort().join() === [...b.authorizedDataClasses].sort().join()
  );
}

type TenantRead = Parameters<typeof composeExternalAiDisclosure>[0]["tenant"];

/** The organization's authorization as one granted task may use it. A withdrawn or absent one stays so. */
function underTaskGrant(tenant: TenantRead, grant: TaskGrantRecord | null | { readonly status: "unavailable" }): TenantRead {
  if (tenant.status !== "read" || tenant.effective.state !== "active") return tenant;
  if (!grant) return { status: "absent" };
  /* A grant that could not be read is not a grant that is not there. Both refuse; the record says which. */
  if ("status" in grant) return grant;
  const scopes = tenant.effective.scopes.filter((s) => s.dataClass !== "agent-mandate");
  return {
    status: "read",
    effective: {
      ...tenant.effective,
      scopes: grant.includeRole ? [...scopes, { purpose: "assistance", dataClass: "agent-mandate" }] : scopes,
    },
  };
}

export async function authorizeExternalAiDisclosure(
  declaration: ExternalAiDisclosureDeclaration | null,
  operatorEnabled: boolean | null,
  modelId: string,
  deps: ProcessorAttestationReadDeps = {},
  /*
   * P5 BYOK B6 — a tenant key's calls are judged against THAT tenant's own attested account
   * (`tenant-byok:<connection>`) and its authorization under it, through the same composer and
   * the same platform policy. The platform account's lineage never covers them.
   */
  accountRef: string = CONFIGURED_ANTHROPIC_ACCOUNT_REF,
): Promise<DisclosureDecision> {
  if (typeof window !== "undefined") throw new Error("External AI disclosure authorization is server-only.");
  const valid =
    !!declaration?.tenantId &&
    isPurpose(declaration.purpose) &&
    declaration.dataClasses.length > 0 &&
    declaration.dataClasses.every(isDataClass) &&
    (declaration.optionalDataClasses ?? []).every(isDataClass);

  const read = async <T>(fn: () => Promise<T>): Promise<T | { status: "unavailable" }> => {
    try {
      return await fn();
    } catch {
      return { status: "unavailable" };
    }
  };
  const [attestation, tenant, grant] = valid
    ? await Promise.all([
        read(() => readLatestProcessorAttestation(ANTHROPIC_MESSAGES_SCOPE, accountRef, deps)),
        read(() =>
          readEffectiveTenantExternalAiDataUse(declaration!.tenantId, ANTHROPIC_MESSAGES_SCOPE, accountRef, deps),
        ),
        read(async () => (declaration!.taskGrant ? readTaskGrantInForce(declaration!.tenantId, declaration!.taskGrant, deps) : null)),
      ])
    : [{ status: "unavailable" as const }, { status: "unavailable" as const }, null];

  return composeExternalAiDisclosure({
    request: {
      serviceScope: ANTHROPIC_MESSAGES_SCOPE,
      purpose: valid ? declaration!.purpose : "assistance",
      requiredDataClasses: valid ? declaration!.dataClasses : [],
      optionalDataClasses: valid ? (declaration!.optionalDataClasses ?? []) : [],
      modelId: typeof modelId === "string" ? modelId : "",
    },
    policy: RECORDED_PLATFORM_DISCLOSURE_POLICY,
    accountRef,
    attestation: attestation as Parameters<typeof composeExternalAiDisclosure>[0]["attestation"],
    tenant: valid && declaration!.taskGrant ? underTaskGrant(tenant as TenantRead, grant) : (tenant as TenantRead),
    operatorEnabled,
    /* Reached only from the generator after it found a configured transport. */
    providerAvailable: true,
  });
}

/**
 * APF-5 — THE DECISION, AS EVIDENCE. A closed shape built from values the gate and the generator
 * already hold; nothing here decides, widens or infers. No prompt, no goal, no evidence text, no
 * provider content, no credential. Recording it says the decision was MADE — never that anything
 * was sent: transport and provider results stay with the message / invocation records, joined by
 * `correlationId`.
 */
export interface ExternalAiDisclosureEvidence {
  readonly tenantId: string;
  readonly actorUserId: string;
  readonly correlationId: string;
  readonly serviceScope: typeof ANTHROPIC_MESSAGES_SCOPE;
  readonly accountRef: string;
  readonly purpose: Purpose;
  readonly declaredDataClasses: readonly DataClass[];
  readonly authorizedDataClasses: readonly DataClass[];
  readonly modelId: string;
  readonly disposition: DisclosureDecision["disposition"];
  readonly processorAttestationId: string | null;
  readonly processorAttestationRevision: number | null;
  readonly tenantAuthorizationId: string | null;
  readonly tenantAuthorizationRevision: number | null;
  readonly components: DisclosureDecision["components"];
  /** AGENT-TASK-GRANT-1. Which grant, work item and agent, and the worst-case cost charged to it. Ids and a number. */
  readonly taskGrant?: TaskGrantRef & { readonly reservedCostMicroUsd: number };
}

export function externalAiDisclosureEvidence(
  declaration: ExternalAiDisclosureDeclaration,
  decision: DisclosureDecision,
  modelId: string,
  correlationId: string,
  accountRef: string = CONFIGURED_ANTHROPIC_ACCOUNT_REF,
): ExternalAiDisclosureEvidence {
  return {
    tenantId: declaration.tenantId,
    actorUserId: declaration.actorUserId,
    correlationId,
    serviceScope: ANTHROPIC_MESSAGES_SCOPE,
    accountRef,
    purpose: declaration.purpose,
    declaredDataClasses: [...new Set([...declaration.dataClasses, ...(declaration.optionalDataClasses ?? [])])],
    authorizedDataClasses: [...decision.authorizedDataClasses],
    modelId,
    disposition: decision.disposition,
    processorAttestationId: decision.attestationId,
    processorAttestationRevision: decision.attestationRevision,
    tenantAuthorizationId: decision.authorizationId,
    tenantAuthorizationRevision: decision.authorizationRevision,
    components: { ...decision.components },
    /* Named on a refusal too, charged with nothing; the generator writes the charge of a call that goes out. */
    ...(declaration.taskGrant
      ? {
          taskGrant: {
            grantId: declaration.taskGrant.grantId,
            workItemId: declaration.taskGrant.workItemId,
            agentId: declaration.taskGrant.agentId,
            reservedCostMicroUsd: 0,
          },
        }
      : {}),
  };
}
