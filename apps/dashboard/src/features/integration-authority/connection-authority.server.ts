/*
 * integration-authority/connection-authority.server.ts — WHO MAY CONNECT, CHANGE OR END an
 * organization's connection to a provider. CONNECTION-AUTHORITY-1.
 *
 * ── THE RULE ────────────────────────────────────────────────────────────────
 *
 *   Governance established   → its founding human, or a human holding a live delegation.
 *   No Governance yet        → the organization's owner. Self-service sign-up creates no Governance,
 *                              so without this a new organization could connect nothing.
 *
 * In both cases the organization is active and the human is an eligible member RIGHT NOW. The owner
 * role stops counting the moment Governance exists: two sources of authority would let one undo the
 * other. A fact that cannot be read is an error, never "there is no Governance here".
 *
 * ── TWO QUESTIONS, ONE ANSWER ───────────────────────────────────────────────
 *
 * `checkConnectionAuthority` locks nothing. It decides what to show and stops a refused request
 * before a provider is contacted. It is NOT the enforcement: authority can end while a provider is
 * answering. `holdConnectionAuthorityWithin` is, inside the transaction that writes.
 *
 * ── WHAT THE LOCKS BUY ──────────────────────────────────────────────────────
 *
 * organization → founding decision → membership → (caller) connection → credential, always in that
 * order. Each is the row that suspending the organization, delegating or revoking authority, and
 * ending a membership write. So such a change commits either before this reads it or after this
 * commits. The locks are SHARED: two people changing two connections never wait for each other. A
 * caller whose rule spans rows ("one own model key") asks to be `alone` in the organization instead.
 *
 * MACHINE PATHS DO NOT COME HERE. Refreshing a token or recording a failed check continues a grant a
 * human already made; it must not stop because that human went on holiday.
 */
import { and, eq } from "drizzle-orm";
import type { ControlPlaneDatabase } from "@/db/client.server";
import { companies } from "@/db/schema/company";
import { decisionRecords } from "@/db/schema/governance";
import { memberships } from "@/db/schema/membership";
import { roles } from "@/db/schema/role";
import { users } from "@/db/schema/user";
import type { TenantContext } from "@/features/auth/tenant/tenant-context";
import { eligibleTenantMemberWhere, joinUsersToMemberships } from "@/features/auth-runtime/member-eligibility";
import { isTenantOnboardingEligible } from "@/features/auth-runtime/identity-repository.server";
import { resolveGovernanceAuthority } from "@/features/governance-decision/authority-read.server";
import { assertServerOnly, resolveIntegrationDbOrNull } from "./integration-read.server";

export type ConnectionAuthorityVerdict = "allowed" | "not-authorized" | "authority-unavailable";

async function mayChangeConnections(db: ControlPlaneDatabase, tenant: TenantContext, hold: false | "share" | "no key update"): Promise<boolean> {
  assertServerOnly();
  if (!tenant?.tenantId || !tenant.userId) return false;

  if (hold) {
    await db.select({ id: companies.id }).from(companies).where(eq(companies.id, tenant.tenantId)).for(hold);
  }
  if (!(await isTenantOnboardingEligible(db, tenant.tenantId))) return false;

  const founding = db
    .select({ id: decisionRecords.id })
    .from(decisionRecords)
    .where(and(eq(decisionRecords.tenantId, tenant.tenantId), eq(decisionRecords.bootstrap, true)))
    .limit(1);
  const [genesis] = await (hold ? founding.for("share") : founding);

  const membership = db
    .select({ roleType: roles.type })
    .from(memberships)
    .innerJoin(users, joinUsersToMemberships())
    .innerJoin(roles, and(eq(roles.id, memberships.roleId), eq(roles.tenantId, memberships.tenantId)))
    .where(eligibleTenantMemberWhere(tenant.tenantId, tenant.userId))
    .limit(1);
  const [member] = await (hold ? membership.for("share") : membership);
  if (!member) return false;

  if (!genesis) return member.roleType === "owner";

  const authority = await resolveGovernanceAuthority(tenant, { getDb: () => db });
  /* The resolver reports a failed read as "no authority", naming no founding decision. One exists. */
  if (authority.bootstrapDecisionId === null) throw new Error("Governance authority could not be read.");
  return authority.authorized;
}

/** The authority could not be read inside a write. The caller rolls back and says so: `authority-unavailable`. */
export class ConnectionAuthorityUnreadable extends Error {}

/** May this human change this tenant's connections? Holds the answer true until `tx` ends. Throws `ConnectionAuthorityUnreadable`. */
export async function holdConnectionAuthorityWithin(
  tx: Parameters<Parameters<ControlPlaneDatabase["transaction"]>[0]>[0],
  tenant: TenantContext,
  options: { readonly alone?: boolean } = {},
): Promise<boolean> {
  try {
    return await mayChangeConnections(tx as unknown as ControlPlaneDatabase, tenant, options.alone ? "no key update" : "share");
  } catch (cause) {
    throw new ConnectionAuthorityUnreadable("Connection authority could not be read.", { cause });
  }
}

/** The same question without locks, for a page and for refusing early. Never the only check before a write. */
export async function checkConnectionAuthority(
  tenant: TenantContext | null,
  deps: { readonly getDb?: () => ControlPlaneDatabase | null } = {},
): Promise<ConnectionAuthorityVerdict> {
  if (!tenant) return "not-authorized";
  try {
    const db = (deps.getDb ?? resolveIntegrationDbOrNull)();
    if (!db) return "authority-unavailable";
    return (await mayChangeConnections(db, tenant, false)) ? "allowed" : "not-authorized";
  } catch {
    return "authority-unavailable";
  }
}
