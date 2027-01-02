/*
 * /api/integrations/google/start — WHERE A TENANT BEGINS AUTHORIZING GOOGLE.
 *
 * ── WHY A ROUTE HANDLER AND NOT A SERVER ACTION ──────────────────────────────
 *
 * This is the FIRST route handler in this repository, and it exists because OAuth is a browser
 * redirect protocol: the user must LEAVE Hebun for Google's consent screen and come back on a
 * plain GET. A server action cannot receive that return trip, so the pair has to be routes.
 *
 * ── WHAT THIS HANDLER REFUSES TO TAKE FROM THE REQUEST ───────────────────────
 *
 * Everything except the fact that it was called, and — since INT-4 — one CAPABILITY NAME. NO
 * tenant id, NO integration id, NO redirect target, NO scopes. The tenant comes from the session;
 * the redirect URI comes from configuration; the scopes are constants. A parameter this handler
 * honoured would be a parameter an attacker could set.
 *
 * ── WHY A CAPABILITY IS SAFE TO ACCEPT WHERE A SCOPE WOULD NOT BE ────────────
 *
 * `?capability=` is matched against a frozen map in `provider-google/contracts.ts` and resolves to
 * scopes written in this repository. An unrecognized value resolves to NOTHING and the request
 * proceeds as an ordinary identity authorization — it is not an error to echo back, it is simply
 * not a capability. So the set of scopes this handler can ever ask Google for, in Hebun's name, is
 * the set spelled out in that file, whatever arrives in the query string.
 *
 * ── WHY UPGRADING IS OPT-IN RATHER THAN THE DEFAULT SCOPE SET ────────────────
 *
 * Widening `GOOGLE_REQUESTED_SCOPES` would make every tenant grant Drive access to sign in, and
 * would delete identity-only as a truthful resting state — the exact claim INT-3 earned. A tenant
 * who wants Drive asks for Drive.
 *
 * ── IT IS AUTHENTICATED TWICE ────────────────────────────────────────────────
 *
 * `middleware.ts` already redirects a request with no session cookie to `/login`, and that check
 * is deliberately not trusted here: the middleware runs on the edge and never touches the
 * database, so a present-but-invalid cookie reaches this code. `resolveTenantContext()` is the
 * authoritative check, and it is what produces the tenant this flow is bound to.
 */
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { getControlPlaneDb } from "@/db/client.server";
import { SESSION_COOKIE_NAME } from "@/features/auth-runtime/session-cookie";
import { resolveTenantContext } from "@/features/auth-runtime/request-session.server";
import { checkConnectionAuthority } from "@/features/integration-authority/connection-authority.server";
import {
  createConnection,
  listConnections,
} from "@/features/integration-authority/integration-repository.server";
import {
  GOOGLE_AUTHORIZATION_ENDPOINT,
  GOOGLE_PROVIDER_KEY,
  composeGoogleAuthorizationScopes,
  googleConnectionForCapability,
} from "@/features/provider-google/contracts";
import { resolveGoogleOAuthEnvironment } from "@/features/provider-google/google-environment.server";
import {
  GOOGLE_OAUTH_STATE_COOKIE,
  mintOAuthState,
  stateCookieOptions,
} from "@/features/provider-google/oauth-state.server";

/** This handler reads cookies and a database. It can never be statically rendered. */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** One page owns every outcome, so a failure is a state a human can read rather than a raw error. */
function back(reason: string): NextResponse {
  return NextResponse.redirect(
    new URL(
      `/integrations/google?outcome=${encodeURIComponent(reason)}`,
      process.env.GOOGLE_OAUTH_REDIRECT_URI ?? "http://localhost:3000",
    ),
  );
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  /*
   * THE ONLY THING READ FROM THE REQUEST. Resolved against a frozen map below; an unknown value
   * becomes no extra scopes rather than an error carrying the attacker's string back to a screen.
   */
  const requestedCapability = request.nextUrl.searchParams.get("capability");

  const config = resolveGoogleOAuthEnvironment();
  /* FAIL CLOSED. An unconfigured deployment offers nothing rather than a broken consent screen. */
  if (config.status !== "configured") return back("not-configured");

  const tenant = await resolveTenantContext();
  if (!tenant) return back("not-authenticated");

  /*
   * The session reference binds the state to THIS session. It is read here and immediately
   * digested — the reference itself is never copied into the state cookie.
   */
  const store = await cookies();
  const sessionReference = store.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionReference) return back("not-authenticated");

  const db = getControlPlaneDb();

  /* CONNECTION-AUTHORITY-1. Before a draft row exists and before a human is sent to Google. */
  const authority = await checkConnectionAuthority(tenant, { getDb: () => db });
  if (authority !== "allowed") return back(authority);

  /*
   * GOOGLE-CAPABILITY-SCOPE-REPAIR-1 · WHICH CONNECTION THIS AUTHORIZATION IS FOR. Resolved from the
   * capability through a frozen map — Drive capabilities to `google-workspace`, YouTube to
   * `google-youtube`, nothing (plain Connect) to `google-workspace`. The two families never share a
   * connection, because Google refused one request carrying both.
   */
  const providerKey = googleConnectionForCapability(requestedCapability);

  /*
   * REUSE THE TENANT'S EXISTING NON-TERMINAL CONNECTION OF THAT FAMILY, or create one. Minting a second
   * `draft` on every click would leave a trail of abandoned rows, and the partial unique index
   * only constrains rows that have resolved an external account.
   */
  const listing = await listConnections(tenant, { getDb: () => db });
  const existing =
    listing.status === "read"
      ? listing.connections.find(
          (c) =>
            c.providerKey === providerKey &&
            c.connectionState !== "disconnected" &&
            c.connectionState !== "revoked",
        )
      : undefined;

  let integrationId = existing?.integrationId;
  if (!integrationId) {
    const created = await createConnection(
      tenant,
      { providerKey, name: providerKey === GOOGLE_PROVIDER_KEY ? "Google Workspace" : "YouTube (Google account)" },
      { getDb: () => db },
    );
    if (created.status !== "created") return back(`connection-${created.reason}`);
    integrationId = created.connection.integrationId;
  }

  const minted = mintOAuthState(
    { tenantId: tenant.tenantId, sessionReference, integrationId },
    config.stateSecret,
  );

  /*
   * ── THE CAPABILITY UPGRADE, RESOLVED THROUGH A FROZEN MAP ─────────────────
   *
   * `include_granted_scopes` stays `false`, so this request must name EVERYTHING the connection
   * needs — identity scopes included. Asking for Drive alone would return a grant without the
   * identity scopes, and the callback's required-scope check would then correctly refuse the
   * connection Hebun had just upgraded.
   *
   * GOOGLE-CAPABILITY-SCOPE-REPAIR-1: "everything the connection needs" includes the capability
   * scopes THIS tenant's connection OF THIS FAMILY was last observed to hold. They come from the
   * connection row resolved above for the session's tenant — never from the request — and the
   * composer refuses any scope of the other family. A new connection asks for identity + one
   * capability.
   */
  const scopes = composeGoogleAuthorizationScopes(requestedCapability, existing?.scopes ?? []);

  const authorize = new URL(GOOGLE_AUTHORIZATION_ENDPOINT);
  authorize.searchParams.set("client_id", config.clientId);
  /* THE CONFIGURED VALUE, VERBATIM. Never built from a Host header — see the environment module. */
  authorize.searchParams.set("redirect_uri", config.redirectUri);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", scopes.join(" "));
  authorize.searchParams.set("state", minted.stateParameter);
  /* PKCE, in addition to the client secret. Defence in depth against code interception. */
  authorize.searchParams.set("code_challenge", minted.codeChallenge);
  authorize.searchParams.set("code_challenge_method", "S256");
  /* A refresh token is only issued offline, and only on a consent Google treats as the first. */
  authorize.searchParams.set("access_type", "offline");
  authorize.searchParams.set("prompt", "consent");
  authorize.searchParams.set("include_granted_scopes", "false");

  const response = NextResponse.redirect(authorize.toString());
  response.cookies.set(
    GOOGLE_OAUTH_STATE_COOKIE,
    minted.cookieValue,
    stateCookieOptions(config.redirectUri),
  );
  return response;
}
