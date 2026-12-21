/*
 * auth-runtime/identity-address-guard.server.ts — P0, does a provider-bound text carry an Identity
 * address of THIS organization's people?
 *
 * Identity owns `users.email`, so the read lives here. It never returns an address: the addresses
 * are compared inside this module and only a COUNT leaves it, so no caller can turn this into a
 * roster of contact addresses.
 *
 * ── TENANT ISOLATION ─────────────────────────────────────────────────────────
 *
 * The tenant is the caller's authenticated one, and the read is predicated on it: the people who
 * hold, or ever held, a membership row in THAT organization. Former and withdrawn members are
 * included on purpose — leaving an organization does not make an address disclosable. No other
 * organization's identities are read. This is NOT the shared member eligibility rule: it asks
 * who ever belonged, not who may be offered or made accountable, so it does not consume that rule.
 *
 * ── FAIL CLOSED ──────────────────────────────────────────────────────────────
 *
 * No tenant, no database, a failed query, or more people than the bound: `unavailable`. The caller
 * refuses to send. A check that could not run is never a check that passed.
 *
 * Order: tenant first (a missing tenant is never `clear`); then the text is canonicalised — a text that
 * never reached a canonical form is `unavailable`, not guessed; a canonical text with no `@` cannot
 * contain a whole address, so it is `clear` without touching the database. Otherwise one read, bounded
 * in rows, by the database (`statement_timeout`, so a slow query is cancelled and its connection
 * released) and by the caller's wait.
 *
 * Server-only.
 */
import { eq, sql } from "drizzle-orm";
import { getControlPlaneDb, type ControlPlaneDatabase } from "@/db/client.server";
import { memberships } from "@/db/schema/membership";
import { users } from "@/db/schema/user";
import { canonicalize, countAddressesIn } from "./identity-address-match";

/** Above this many people the check cannot vouch for completeness, so it refuses. */
export const MAX_IDENTITY_ADDRESSES = 5_000;

/** A read slower than this is treated as unavailable, so the request is refused rather than held. */
export const IDENTITY_ADDRESS_READ_TIMEOUT_MS = 2_000;

export type IdentityAddressCheck =
  | { readonly status: "clear" }
  | { readonly status: "found"; readonly count: number }
  | { readonly status: "unavailable" };

export interface IdentityAddressGuardDeps {
  readonly getDb?: () => ControlPlaneDatabase | null;
  readonly timeoutMs?: number;
}

export type CheckIdentityAddresses = (tenantId: string | undefined, text: string) => Promise<IdentityAddressCheck>;

/** The log line for a refusal. Status and count only — never an address. */
export function identityAddressRefusalLogLine(check: Exclude<IdentityAddressCheck, { status: "clear" }>): string {
  return check.status === "found"
    ? `[heby-model] not sent: identity address in request (count=${check.count})`
    : "[heby-model] not sent: identity address check unavailable";
}

export async function checkTenantIdentityAddresses(
  tenantId: string | undefined,
  text: string,
  deps: IdentityAddressGuardDeps = {},
): Promise<IdentityAddressCheck> {
  if (typeof window !== "undefined") throw new Error("Identity address checks are server-only.");
  if (!tenantId) return { status: "unavailable" };
  const canonical = canonicalize(text);
  if (!canonical.resolved) return { status: "unavailable" };
  if (!canonical.text.includes("@")) return { status: "clear" };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const db = deps.getDb ? deps.getDb() : getControlPlaneDb();
    if (!db) return { status: "unavailable" };
    const ms = deps.timeoutMs ?? IDENTITY_ADDRESS_READ_TIMEOUT_MS;
    const read = db.transaction(async (tx) => {
      await tx.execute(sql.raw(`set local statement_timeout = ${Math.trunc(ms)}`));
      return tx
        .select({ email: users.email })
        .from(users)
        .innerJoin(memberships, eq(memberships.userId, users.id))
        .where(eq(memberships.tenantId, tenantId))
        .limit(MAX_IDENTITY_ADDRESSES + 1);
    });
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("timeout")), ms + 500);
    });
    const rows = await Promise.race([read, timeout]);
    if (rows.length > MAX_IDENTITY_ADDRESSES) return { status: "unavailable" };
    const count = countAddressesIn(text, rows.map((r) => r.email));
    if (count === "unresolved") return { status: "unavailable" };
    return count > 0 ? { status: "found", count } : { status: "clear" };
  } catch {
    return { status: "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}
