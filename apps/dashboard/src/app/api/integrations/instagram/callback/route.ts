/*
 * /api/integrations/instagram/callback — WHERE AN INSTAGRAM AUTHORIZATION BECOMES A CONNECTION.
 *
 * ── THIS IS AN ATTACKABLE SURFACE, AND IT IS ORDERED ACCORDINGLY ─────────────
 *
 * A GET, reachable by anyone, carrying attacker-controllable parameters, whose job is to bind an
 * external account to a tenant. The classic attack is not subtle: an attacker completes consent with
 * THEIR Instagram account, keeps the callback URL, and gets a logged-in victim to visit it. Without
 * state, the victim's tenant is now bound to the attacker's account and every later observation
 * describes somebody else.
 *
 * So the order is not stylistic. The state is verified BEFORE the code is exchanged, and the cookie
 * is destroyed on every exit, so an intercepted URL is worth one attempt at most.
 *
 * ── EVERY REFUSAL LOOKS THE SAME FROM OUTSIDE ────────────────────────────────
 *
 * Which state check failed — signature, nonce, session, tenant, expiry — is never disclosed. That
 * distinction is a free oracle for somebody probing the flow.
 *
 * ── NOTHING HERE IS LOGGED ───────────────────────────────────────────────────
 *
 * The authorization code, both tokens and the state cookie all pass through this function. There is
 * no `console` call in this file and no path that re-throws a provider response.
 *
 * ── WHAT THIS ROUTE IS NOT ALLOWED TO BECOME ─────────────────────────────────
 *
 * A completed OAuth ceremony is a CONNECTION and nothing more. It is not a Governance decision, not
 * a standing observation authorization, and not an observation. This file therefore imports no
 * governance authority, no standing-authorization writer and no observation runtime, and a firewall
 * test asserts that it never does. A tenant who connects Instagram has authorized Hebun to hold a
 * credential — not to go and look.
 */
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { getControlPlaneDb } from "@/db/client.server";
import { SESSION_COOKIE_NAME } from "@/features/auth-runtime/session-cookie";
import { resolveTenantContext } from "@/features/auth-runtime/request-session.server";
import { checkConnectionAuthority } from "@/features/integration-authority/connection-authority.server";
import { listConnections } from "@/features/integration-authority/integration-repository.server";
import { discardSwitchCandidate, retireSupersededConnection } from "@/features/provider-connection-lifecycle/disconnect-connection.server";
import { isTerminalConnectionState } from "@/features/integration-authority/contracts";
import { coversRequiredScopes } from "@/features/provider-instagram/contracts";
import { resolveInstagramOAuthEnvironment } from "@/features/provider-instagram/instagram-environment.server";
import {
  exchangeAuthorizationCode,
  exchangeForLongLivedToken,
} from "@/features/provider-instagram/instagram-oauth-transport.server";
import {
  INSTAGRAM_OAUTH_STATE_COOKIE,
  verifyInstagramOAuthState,
} from "@/features/provider-instagram/instagram-oauth-state.server";
import { commitInstagramGrant } from "@/features/provider-instagram/bind-instagram-grant.server";
import { verifyInstagramAccessToken } from "@/features/provider-instagram/verify-instagram-connection.server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function outcome(reason: string): NextResponse {
  const response = NextResponse.redirect(
    new URL(
      `/integrations/instagram?outcome=${encodeURIComponent(reason)}`,
      process.env.INSTAGRAM_OAUTH_REDIRECT_URI ?? "http://localhost:3000",
    ),
  );
  /* SINGLE USE. The cookie is cleared on every exit path, success or failure. */
  response.cookies.delete(INSTAGRAM_OAUTH_STATE_COOKIE);
  return response;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const config = resolveInstagramOAuthEnvironment();
  if (config.status !== "configured") return outcome("not-configured");

  const tenant = await resolveTenantContext();
  if (!tenant) return outcome("not-authenticated");

  const store = await cookies();
  const sessionReference = store.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionReference) return outcome("not-authenticated");

  const params = request.nextUrl.searchParams;

  /*
   * THE USER DECLINED, or Meta refused. Handled before anything else so a denial is a calm outcome
   * rather than a state failure — and the state cookie still gets destroyed.
   */
  const providerError = params.get("error");
  if (providerError) {
    return outcome(providerError === "access_denied" ? "declined" : "instagram-error");
  }

  /* ── 1. STATE, BEFORE ANYTHING IS EXCHANGED ─────────────────────────────── */
  const verified = verifyInstagramOAuthState(
    {
      cookieValue: store.get(INSTAGRAM_OAUTH_STATE_COOKIE)?.value,
      stateParameter: params.get("state") ?? undefined,
      sessionReference,
      tenantId: tenant.tenantId,
    },
    config.stateSecret,
  );
  /* ONE label for every reason. Which check failed is never disclosed. */
  if (!verified.ok) return outcome("invalid-state");

  const code = params.get("code");
  if (!code) return outcome("missing-code");

  const db = getControlPlaneDb();
  const now = new Date();
  const integrationId = verified.payload.integrationId;

  /*
   * CONNECTION-AUTHORITY-1. The state proves who STARTED this; authority may have ended since. Asked
   * before the code is spent, and again inside the commit, because the exchange takes time.
   */
  const authority = await checkConnectionAuthority(tenant, { getDb: () => db });
  if (authority !== "allowed") return outcome(authority);

  /* ── 2. EXCHANGE THE CODE. Short-lived token, account id, stated permissions. ── */
  const exchanged = await exchangeAuthorizationCode({ code }, config);
  if (!exchanged.ok) return outcome(`exchange-${exchanged.failure}`);

  /*
   * The token response must still be well formed — Meta states an account id on it, and a response
   * without one is not a grant this ceremony understands. It is NOT used as an identity: see the
   * verifier call below.
   */
  if (!exchanged.grant.accountId) return outcome("exchange-malformed");

  /*
   * ── 3. IF INSTAGRAM STATED THE GRANT, IT MUST COVER THIS CONNECTION ─────
   *
   * Checked against what INSTAGRAM SAID it granted, not what Hebun asked for. A user can decline a
   * permission on the consent screen, and a connection built on a grant that cannot read the
   * account would be a connection to nobody. THIS REFUSAL IS UNCHANGED.
   *
   * WHEN INSTAGRAM STATED NOTHING, THIS ROUTE DECIDES NOTHING. `null` is not an empty grant and is
   * not refused here: a route inventing a scope verdict from an absent field would be a second
   * scope authority, and this repository has exactly one — the verifier below, which reads the
   * account for real and cannot succeed without `instagram_business_basic`. So an unstated grant
   * proceeds to that read and is settled there, and a connection still cannot become `connected`
   * without a real provider answer.
   *
   * A grant stated in a shape Hebun could not read never reaches this line — the transport refuses
   * it as malformed.
   */
  const statedScopes = exchanged.grant.grantedScopes;
  if (statedScopes !== null && !coversRequiredScopes(statedScopes)) {
    return outcome("insufficient-scope");
  }

  /*
   * ── 4. AND ONLY A LONG-LIVED TOKEN IS WORTH STORING ─────────────────────
   *
   * The short-lived token dies in about an hour. Storing it would produce a connection that reports
   * itself healthy and stops working before anyone looks again — a connection that lies. If this
   * exchange fails, NOTHING is stored and the tenant is told to try again; a grant Hebun cannot hold
   * durably is a grant Hebun declines to half-hold.
   */
  const longLived = await exchangeForLongLivedToken(exchanged.grant.accessToken, config);
  if (!longLived.ok) return outcome(`long-lived-${longLived.failure}`);

  /*
   * ── 5. WHO IS THIS TOKEN? ASKED WHILE IT IS ONLY IN MEMORY ─────────────
   *
   * INSTAGRAM-OAUTH-INTEGRITY-AUDIT-1. This used to store the token first and read `/me` with the
   * stored copy. A reconnect that came back with a DIFFERENT account was then refused
   * `account-changed` only after its token had replaced the bound account's — and two first-binding
   * callbacks could interleave between the commits and leave a row bound to one account holding the
   * other's token. Both were reproduced against the released code before this changed.
   *
   * So the proof comes first: the same `/me` read and the same verdict, on the exact bytes that are
   * about to be stored. A failure here writes NOTHING — no credential, no lifecycle move, no failure
   * record — because nothing about the connection has changed: a token Hebun could not prove was
   * never admitted, and the connection keeps whatever it already held.
   *
   * NO ACCOUNT ID IS PASSED. Identity is the verifier's to establish from the provider's own answer
   * at `/me`; the id the route had to hand — the token response's `user_id` — is precisely the value
   * that addressed nothing.
   */
  const verification = await verifyInstagramAccessToken(
    longLived.grant.accessToken,
    {},
    /* PUBLISH-0: Meta's own statement, so a stated publishing grant is recorded, never assumed. */
    statedScopes,
  );
  if (!verification.ok) return outcome(`verification-${verification.failure}`);

  /*
   * ── 6. IS THIS REPLACEMENT ACTUALLY A REPLACEMENT? ──────────────────────
   *
   * On a switch, `integrationId` is a NEW candidate row and `supersedesIntegrationId` names the
   * connection it would replace. If Meta hands back the SAME account the incumbent already holds —
   * the human re-picked the account they were already using — then recording it here would try to
   * put one account on two non-terminal rows, which the partial unique index
   * `integrations_tenant_provider_account_uq` forbids.
   *
   * So it is settled before any write: the candidate is retired instead of the incumbent, and the
   * incumbent is left exactly as it was, still connected and still holding its own credential. The
   * new token was never stored anywhere, so there is nothing of it to discard.
   */
  const supersedes = verified.payload.supersedesIntegrationId;
  if (supersedes) {
    const listing = await listConnections(tenant, { getDb: () => db });
    const incumbent =
      listing.status === "read"
        ? listing.connections.find((c) => c.integrationId === supersedes && !isTerminalConnectionState(c.connectionState))
        : undefined;

    if (incumbent && incumbent.externalAccountId === verification.facts.externalAccountId) {
      /* Not a switch after all. Discard the candidate. */
      const discarded = await discardSwitchCandidate(tenant, integrationId, { getDb: () => db });
      /* Already discarded by the other person: nothing was replaced, and the account is connected. */
      if (discarded.status === "refused" && discarded.reason !== "connection-illegal-transition") {
        /* Another person bound the shared candidate to a different account: their switch stands. */
        return outcome(discarded.reason === "candidate-in-use" ? "record-account-changed" : discarded.reason);
      }
      return outcome("connected");
    }
  }

  /*
   * ── 7. STORE AND BIND, IN ONE COMMIT ────────────────────────────────────
   *
   * `commitInstagramGrant` locks the row, compares the CURRENT binding with the authority's own
   * rule, stores or replaces the credential through INT-2 inside that transaction, and records
   * `connected` with the VERIFIER's facts — the grant Hebun proved, not the grant Meta reports. A
   * different account is refused having written nothing; any later refusal rolls the credential
   * write back with it. A concurrent callback for the same row waits, then sees what this one bound.
   *
   * NO ACCOUNT-CHANGE PERMISSION IS PASSED, AND NONE EXISTS. A candidate row names no account yet,
   * so the `account-changed` refusal is never reached for a switch — the invariant is obeyed rather
   * than waived. An ordinary reconnect goes through the same call against its own row, where a
   * different account still fails closed.
   */
  const recorded = await commitInstagramGrant(
    tenant,
    integrationId,
    {
      accessToken: longLived.grant.accessToken,
      /*
       * A REAL INSTANT FROM META'S OWN `expires_in`, not a constant. There is no `oauth_refresh`
       * row to write beside it: Instagram issues no separate refresh credential.
       */
      expiresAt: longLived.grant.expiresAt,
    },
    verification.facts,
    now,
    { getDb: () => db, supersedes },
  );
  if (recorded === "record-account-changed" || recorded === "record-account-already-connected") {
    /* This row binds nothing now, and an empty draft beside the account blocks publishing. A bound row is refused here. */
    await discardSwitchCandidate(tenant, integrationId, { getDb: () => db });
  }
  if (recorded !== "connected") return outcome(recorded);

  /*
   * ── 8. THE OLD CONNECTION IS RETIRED LAST, AND ONLY NOW ─────────────────
   *
   * Everything above could still have failed: the exchange, the token, the verification, the
   * record. Each of those exits leaves the incumbent connected, holding its own live credential,
   * untouched — which is the whole point of building the replacement on a separate row.
   *
   * A failure HERE is the one remaining partial state, and it is the harmless direction: two
   * connected rows, the new one correct and the old one still valid. Nothing is lost and no secret
   * is stranded; the tenant can disconnect the old one. Until then another switch is refused.
   */
  if (supersedes) {
    const retired = await retireSupersededConnection(tenant, supersedes, { getDb: () => db });
    /* Another person's switch may have ended the old one already: that is the wanted end, not a failure. */
    if (retired.status === "refused" && retired.reason !== "connection-illegal-transition") return outcome(`retire-${retired.reason}`);
  }

  /*
   * THE CEREMONY ENDS HERE. No standing observation authorization is written, no subject is
   * admitted, and no observation is run. Hebun now holds a credential for an account it has proved
   * it can read — which is a different, smaller claim than being authorized to read it on a
   * schedule, and that claim belongs to Governance.
   */
  return outcome("connected");
}
