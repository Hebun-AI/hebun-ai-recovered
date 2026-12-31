/*
 * provider-connection-lifecycle/disconnect-connection.server.ts — ending one tenant's provider
 * connection, through the two authorities that already own the halves.
 *
 * ── WHY THIS IS A FEATURE MODULE AND NOT A SERVER ACTION ────────────────────
 *
 * The first version of this lived in `src/app/(dashboard)/integrations/instagram/actions.ts` and
 * imported the credential authority directly. A released INT-2 firewall refused it, and the refusal
 * was right: only the two OAuth CALLBACK routes may reach `integration-credentials` from `src/app`,
 * because they hold tokens a provider has just issued, and the exemption is a NAMED list precisely
 * so a pattern cannot admit the next file without a reviewer. Its stated reason — "a surface that
 * could reach the vault would eventually render it" — is about the module boundary, not about
 * whether a given caller happens to touch plaintext.
 *
 * Widening that list to fit a button would have been the wrong repair. The composition moved here
 * instead, and the server action became a thin caller of it. `src/app` no longer names the vault.
 *
 * ── IT IS AN ORCHESTRATOR. IT OWNS NO TABLE ─────────────────────────────────
 *
 * No schema import, no insert, no update. `revokeCredential` and
 * `disconnectConnection` were both already released, both tenant-predicated, both audited, and both
 * had ZERO callers. This is the caller — the same shape `self-service-signup` uses to compose the
 * identity, credential and tenant authorities without becoming one.
 *
 * ── ONE TRANSACTION, AND THE ROW IS HELD FIRST ─────────────────────────────
 *
 * The halves used to run in two transactions, secret first. A callback committing between them stored
 * a new token on a connection that then became `disconnected`: a human told access had ended while the
 * secret was still spendable. CONNECTION-AUTHORITY-1 reproduced it. Now the authority and the
 * connection row are held, every live secret is revoked and the lifecycle moves in one commit, so
 * nothing can be stored in between and a failure in either half leaves both as they were.
 *
 * ── WHAT IT CANNOT CLAIM ────────────────────────────────────────────────────
 *
 * It revokes NOTHING at the provider. No deauthorization endpoint is implemented for any provider
 * here, so the outcome deliberately says `hebun-access-ended` rather than anything resembling
 * "revoked at the provider", and the connection reaches `disconnected` and never `revoked` — the
 * integration authority reserves that for "the provider ended it", a claim this cannot support.
 *
 * Stored provider observations are untouched. The provider did say those things, at those instants.
 */
import type { TenantContext } from "@/features/auth/tenant/tenant-context";
import { getControlPlaneDb, type ControlPlaneDatabase } from "@/db/client.server";
import { ConnectionAuthorityUnreadable, holdConnectionAuthorityWithin } from "@/features/integration-authority/connection-authority.server";
import { isTerminalConnectionState } from "@/features/integration-authority/contracts";
import {
  disconnectConnection,
  listConnections,
  lockConnectionWithin,
} from "@/features/integration-authority/integration-repository.server";
import {
  listCredentialMetadata,
  revokeCredential,
} from "@/features/integration-credentials/credential-repository.server";

export type DisconnectProviderOutcome =
  /** Every live credential was revoked and the connection is terminal. */
  | { readonly status: "hebun-access-ended" }
  /** Nothing non-terminal existed for this tenant. Idempotent, not an error. */
  | { readonly status: "nothing-to-do" }
  | {
      readonly status: "refused";
      /** Prefixed so a surface can tell which half declined without inventing a vocabulary. */
      readonly reason: string;
    };

export interface DisconnectProviderDeps {
  readonly getDb?: () => ControlPlaneDatabase;
}

/**
 * End this tenant's connection to one provider.
 *
 * THE TENANT IS THE CALLER'S RESOLVED CONTEXT and the connection is re-derived from that tenant's
 * own listing — there is no integration id parameter, so no caller can name a row it does not own.
 * A cross-tenant id would not merely be refused; it cannot be expressed.
 */
export async function disconnectProviderConnection(
  tenant: TenantContext | null,
  providerKey: string,
  deps: DisconnectProviderDeps = {},
): Promise<DisconnectProviderOutcome> {
  if (!tenant?.tenantId) return { status: "refused", reason: "no-authorized-tenant-context" };

  const listing = await listConnections(tenant, deps);
  if (listing.status !== "read") return { status: "refused", reason: "connections-unavailable" };

  const live = listing.connections.filter(
    (c) =>
      c.providerKey === providerKey &&
      c.connectionState !== "disconnected" &&
      c.connectionState !== "revoked",
  );
  /*
   * ── WHICH ONE, NOW THAT THERE CAN BE TWO ────────────────────────────────
   *
   * An account switch creates a replacement row while the incumbent is still connected, so for a
   * short window this tenant has two non-terminal Instagram connections. "Disconnect" means the one
   * the human can see, and the surface shows the account-bearing one — an accountless row is an
   * in-flight candidate the tenant was never told about. Picking the first row in listing order
   * would make the button's meaning depend on insertion order.
   */
  const connection = live.find((c) => c.externalAccountId !== null) ?? live[0];
  if (!connection) return { status: "nothing-to-do" };

  return await endConnection(tenant, connection.integrationId, deps);
}

/**
 * End ONE named connection, because a replacement for it has been verified and recorded.
 *
 * ── WHY THIS ONE TAKES AN ID WHEN ITS SIBLING REFUSES TO ────────────────────
 *
 * `disconnectProviderConnection` deliberately has no id parameter: it serves a browser-triggered
 * button, and a signature with nowhere to put an id cannot be aimed at another tenant's row. This
 * one is aimed by definition — an account switch must retire the specific connection it replaced,
 * not "whichever one is active", which by then is ambiguous because the replacement is also active.
 *
 * The id it accepts is NOT browser-supplied. Its only caller reads it out of the HMAC-signed OAuth
 * state, where the start route wrote a row it had already resolved from this tenant's own listing.
 * Underneath, both authorities re-check the tenant predicate and answer `not-found` for a row this
 * tenant does not own, so a forged id fails closed rather than reaching another customer.
 */
export async function retireSupersededConnection(
  tenant: TenantContext | null,
  integrationId: string,
  deps: DisconnectProviderDeps = {},
): Promise<DisconnectProviderOutcome> {
  if (!tenant?.tenantId) return { status: "refused", reason: "no-authorized-tenant-context" };
  return await endConnection(tenant, integrationId, deps);
}

/**
 * Discard the candidate row of a switch that turned out to replace nothing.
 *
 * Two people switching at once share one candidate. If the other one has bound it meanwhile, it is
 * the organization's live connection, not a leftover, and it is refused `candidate-in-use`.
 */
export async function discardSwitchCandidate(
  tenant: TenantContext | null,
  integrationId: string,
  deps: DisconnectProviderDeps = {},
): Promise<DisconnectProviderOutcome> {
  if (!tenant?.tenantId) return { status: "refused", reason: "no-authorized-tenant-context" };
  return await endConnection(tenant, integrationId, deps, { onlyUnbound: true });
}

/** Rolls the whole ending back. Never escapes this module. */
class Abort extends Error {
  constructor(readonly reason: string) {
    super(reason);
  }
}

/** The composition both entry points share: hold, revoke every live secret, move the lifecycle. */
async function endConnection(
  tenant: TenantContext,
  integrationId: string,
  deps: DisconnectProviderDeps,
  options: { readonly onlyUnbound?: boolean } = {},
): Promise<DisconnectProviderOutcome> {
  try {
    return await (deps.getDb ?? getControlPlaneDb)().transaction(async (tx): Promise<DisconnectProviderOutcome> => {
      if (!(await holdConnectionAuthorityWithin(tx, tenant))) throw new Abort("not-authorized");
      const current = await lockConnectionWithin(tx, tenant, integrationId);
      if (!current) throw new Abort("connection-not-found");
      if (options.onlyUnbound && current.externalAccountId !== null) throw new Abort("candidate-in-use");
      const within = { getDb: () => tx as unknown as ControlPlaneDatabase };

      const credentials = await listCredentialMetadata(tenant, integrationId, within);
      if (credentials.status !== "read") throw new Abort("credential-unavailable");
      for (const credential of credentials.credentials.filter((c) => c.live)) {
        const revoked = await revokeCredential(tenant, credential.credentialId, within);
        if (revoked.status === "refused") throw new Abort(`credential-${revoked.reason}`);
      }

      /* Somebody else ended it while this waited. It holds no live secret now, which is what was asked. */
      if (isTerminalConnectionState(current.connectionState)) return { status: "hebun-access-ended" };

      const ended = await disconnectConnection(tenant, integrationId, within);
      if (ended.status === "refused") throw new Abort(`connection-${ended.reason}`);
      return { status: "hebun-access-ended" };
    });
  } catch (error) {
    if (error instanceof Abort) return { status: "refused", reason: error.reason };
    if (error instanceof ConnectionAuthorityUnreadable) return { status: "refused", reason: "authority-unavailable" };
    throw error;
  }
}
