"use server";

/*
 * HEBY-COORDINATOR-1 — a goal for the agents: propose a plan, review it after a change, approve it, read where it stands.
 * The tenant and the person come from the session. Everything the client sends is checked again by the seam, and only a
 * Governance authority is answered. A later task is started, accepted and stopped through the released package doors.
 */
import { revalidatePath } from "next/cache";
import { resolveTenantContext } from "@/features/auth-runtime/request-session.server";
import type { ApprovePlanResult, PlanProgressRead, PlanReviewResult, PlanStepChoice } from "@/features/heby-coordination/contracts";
import { approveCoordinationPlan, proposeCoordinationPlan, readCoordinationPlan, reviewCoordinationPlan } from "@/features/heby-coordination/coordination-plan.server";

export async function proposeCoordinationPlanAction(input: { readonly goal: string }): Promise<PlanReviewResult> {
  return proposeCoordinationPlan(await resolveTenantContext(), { goal: input?.goal });
}

export async function reviewCoordinationPlanAction(input: { readonly requestKey: string; readonly goal: string; readonly steps: readonly PlanStepChoice[] }): Promise<PlanReviewResult> {
  return reviewCoordinationPlan(await resolveTenantContext(), { requestKey: input?.requestKey, goal: input?.goal, steps: input?.steps });
}

export async function approveCoordinationPlanAction(input: {
  readonly requestKey: string;
  readonly goal: string;
  readonly steps: readonly PlanStepChoice[];
  readonly start: {
    readonly roleMandateId: string | null;
    readonly inputRefs: readonly string[];
    readonly hours: number;
    readonly maxCalls: number;
    readonly maxCostMicroUsd: number;
    readonly justification: string;
    readonly emptyScopeConfirmed: boolean;
    readonly draftTitle: string;
    readonly artifactType: string;
    readonly intendedDestination?: string;
    readonly words: string;
  };
}): Promise<ApprovePlanResult> {
  const { start } = input ?? {};
  const result = await approveCoordinationPlan(await resolveTenantContext(), {
    requestKey: input?.requestKey,
    goal: input?.goal,
    steps: input?.steps,
    start: {
      roleMandateId: start?.roleMandateId,
      inputRefs: start?.inputRefs,
      hours: start?.hours,
      maxCalls: start?.maxCalls,
      maxCostMicroUsd: start?.maxCostMicroUsd,
      justification: start?.justification,
      emptyScopeConfirmed: start?.emptyScopeConfirmed,
      draftTitle: start?.draftTitle,
      artifactType: start?.artifactType,
      ...(start?.intendedDestination === undefined ? {} : { intendedDestination: start.intendedDestination }),
      words: start?.words,
    },
  });
  if (result.status === "approved") revalidatePath("/director/work");
  return result;
}

export async function readCoordinationPlanAction(input: { readonly planId: string }): Promise<PlanProgressRead> {
  return readCoordinationPlan(await resolveTenantContext(), input?.planId);
}
