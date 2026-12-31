/*
 * INSTAGRAM ACCOUNT LIFECYCLE — the boundaries, proved from source.
 *
 * Two controls were added to a released OAuth surface: "connect a different account", and
 * "disconnect". Both are consequential, both sit on a multi-tenant page, and one of them ends a
 * grant. This file proves what they are INCAPABLE of doing.
 *
 * The property that matters most here is not new: two tenants in this deployment hold connections
 * to the SAME external Instagram account. Anything keyed on the provider's account id rather than
 * on the tenant would let one customer's disconnect end another customer's connection.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");
/** Source with comments stripped. A rule about CODE must not be broken by prose that denies it. */
const codeOf = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/.*$/gm, "$1");

function collect(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) return collect(p);
    return entry.isFile() && /\.tsx?$/.test(entry.name) ? [p.replace(/\\/g, "/")] : [];
  });
}

const TRANSPORT = "src/features/provider-instagram/instagram-oauth-transport.server.ts";
const START = "src/app/api/integrations/instagram/start/route.ts";
const CALLBACK = "src/app/api/integrations/instagram/callback/route.ts";
const ACTION = "src/app/(dashboard)/integrations/instagram/actions.ts";
const PAGE = "src/app/(dashboard)/integrations/instagram/page.tsx";
const MODEL = "src/features/instagram-connection-surface/model.ts";
/*
 * WHERE THE COMPOSITION ACTUALLY LIVES. An earlier version of this surface did it inline in the
 * server action and imported the credential authority from `src/app`; a released INT-2 firewall
 * refused that, and the composition moved here rather than the boundary moving for it.
 */
const LIFECYCLE = "src/features/provider-connection-lifecycle/disconnect-connection.server.ts";
/* The single writer of `connected`, and the only holder of the account-change invariant. */
const AUTHORITY = "src/features/integration-authority/integration-repository.server.ts";

const TRANSPORT_CODE = codeOf(read(TRANSPORT));
const START_CODE = codeOf(read(START));
const CALLBACK_CODE = codeOf(read(CALLBACK));
const AUTHORITY_CODE = codeOf(read(AUTHORITY));
const ACTION_CODE = codeOf(read(ACTION));
const PAGE_CODE = codeOf(read(PAGE));
const LIFECYCLE_CODE = codeOf(read(LIFECYCLE));

/* ── 1 · the authorization URL gains one field, and only when asked ─────────── */

function forceReauthIsOptOutByDefault(): void {
  assert.match(
    TRANSPORT_CODE,
    /if \(options\.forceReauth === true\) url\.searchParams\.set\("force_reauth", "true"\)/,
    "`force_reauth` is set only on an explicit true — never defaulted on",
  );
  /*
   * ABSENT RATHER THAN FALSE. Meta's documentation describes the login page as shown "if the
   * `force_reauth` parameter field is passed in" — the FIELD, not its value. Sending
   * `force_reauth=false` is therefore not obviously the same as omitting it, and the code omits it.
   */
  assert.ok(
    !/force_reauth", "false"/.test(TRANSPORT_CODE),
    "a false value is never sent — the field is omitted instead",
  );
}

function theSwitchFlagCannotWidenAnything(): void {
  /* Scopes still come from the frozen constant, never from a parameter. */
  assert.match(
    TRANSPORT_CODE,
    /url\.searchParams\.set\("scope", INSTAGRAM_REQUESTED_SCOPES\.join\(","\)\)/,
    "the scope set is still the frozen constant",
  );

  /*
   * SCOPED TO THE AUTHORIZATION BUILDER. The first version of this scanned the whole module and
   * swept in the TOKEN-EXCHANGE builders' own parameters (`client_secret`, `access_token`,
   * `grant_type`) — a census of the wrong function. Those belong to a different call, to a
   * different endpoint, and none of them is ever placed on a URL a browser follows.
   */
  const fnStart = TRANSPORT_CODE.indexOf("export function buildInstagramAuthorizationUrl");
  assert.ok(fnStart >= 0, "the authorization builder was located");
  /*
   * THE END BOUNDARY IS ASSERTED, NOT ASSUMED. The first attempt searched for the next
   * `export function` and got -1, because every later export in this module is `export async
   * function` — and `slice(start, -1)` silently returns almost the whole file rather than failing.
   * A scanner that looks scoped and is not is worse than no scanner.
   */
  const fnEnd = TRANSPORT_CODE.indexOf("\n}", fnStart);
  assert.ok(fnEnd > fnStart, "the authorization builder's closing brace was located");
  const authorizeFn = TRANSPORT_CODE.slice(fnStart, fnEnd);
  assert.ok(
    !authorizeFn.includes("client_secret") && !authorizeFn.includes("grant_type"),
    "the slice really is just the authorization builder — no token-exchange code leaked in",
  );
  const params = [...authorizeFn.matchAll(/searchParams\.set\("([a-z_]+)"/g)].map((m) => m[1]!);
  assert.deepEqual(
    params.sort(),
    ["client_id", "force_reauth", "redirect_uri", "response_type", "scope", "state"].sort(),
    "the authorization URL carries exactly these six fields and no seventh",
  );

  /*
   * The route reads ONE query parameter, and it feeds only the re-auth flag. The name is a named
   * constant rather than an inline literal, so the census counts `.get(` CALLS and then pins the
   * constant — matching only string literals would have found none and passed vacuously.
   */
  const gets = [...START_CODE.matchAll(/searchParams\.get\(/g)].length;
  assert.equal(gets, 1, "the start route reads exactly one query parameter");
  assert.match(
    START_CODE,
    /const SWITCH_ACCOUNT_PARAM = "switch" as const/,
    "…and it is the account-switch flag",
  );
  assert.match(
    START_CODE,
    /searchParams\.get\(SWITCH_ACCOUNT_PARAM\) === "1"/,
    "…read as an exact match, not a truthiness test",
  );
  assert.match(
    START_CODE,
    /forceReauth: switchAccount/,
    "…and it reaches the re-auth flag",
  );

  /*
   * IT NOW REACHES A SECOND PLACE, AND THIS ASSERTION WAS REWRITTEN RATHER THAN DELETED.
   *
   * It used to read "…and it reaches nothing but the re-auth flag", which was true of the released
   * flow and was exactly what made it break: forcing re-authentication let a human pick a different
   * account, and then NOTHING carried that intent to the callback, where the integration authority
   * refused the changed account as a substitution attack. Production produced `record-account-changed`
   * three times.
   *
   * So the flag now reaches two destinations and no more — the re-auth parameter, and the minted
   * state. The census below is what keeps "no more" true.
   */
  const destinations = [...START_CODE.matchAll(/(\w+): switchAccount\b/g)].map((m) => m[1]!);
  assert.deepEqual(
    destinations.sort(),
    ["accountSwitch", "forceReauth"].sort(),
    "the switch flag reaches exactly the re-auth parameter and the signed state — nothing else",
  );
}

/* ── 1b · the switch intent is unforgeable because it is signed ────────────── */

function theSwitchIntentTravelsOnlyInsideTheSignature(): void {
  /* The start route puts it into the MINTED state, not onto the redirect URL. */
  assert.match(
    START_CODE,
    /mintInstagramOAuthState\(\s*\{[^}]*accountSwitch: switchAccount/,
    "the intent is minted into the signed state",
  );
  assert.ok(
    !/searchParams\.set\("[^"]*switch/i.test(START_CODE),
    "…and never placed on the authorization URL, where a browser could re-add it",
  );

  /*
   * THE ROW BEING RETIRED IS SIGNED TOO, AND THE CALLBACK READS IT FROM `verified.payload` ALONE.
   *
   * That id selects a connection whose credentials get revoked and whose lifecycle ends. Read from
   * a query parameter it would be an instruction from the browser about which connection to
   * destroy.
   */
  assert.match(
    CALLBACK_CODE,
    /const supersedes = verified\.payload\.supersedesIntegrationId/,
    "the callback takes the retirement target from the signed payload",
  );
  assert.ok(
    !/params\.get\([^)]*(switch|supersede)/i.test(CALLBACK_CODE),
    "…and never from a query parameter",
  );
  /* CONNECTION-AUTHORITY-1: the candidate goes through its own entry, which refuses a row someone bound. */
  const retireCalls = [...CALLBACK_CODE.matchAll(/(retireSupersededConnection|discardSwitchCandidate)\(\s*tenant,\s*(\w+)/g)]
    .map((m) => `${m[1]}:${m[2]}`)
    .sort();
  assert.deepEqual(
    retireCalls,
    ["discardSwitchCandidate:integrationId", "discardSwitchCandidate:integrationId", "retireSupersededConnection:supersedes"],
    "the callback retires exactly two things: the signed target, or the candidate it just built",
  );

  /*
   * ── THE AUTHORITY HAS NO ESCAPE HATCH, AND MUST NOT REGROW ONE ──────────
   *
   * The first repair for `record-account-changed` added an `allowAccountChange` parameter here. It
   * was withdrawn: a switch builds a NEW row, whose account is null, so the comparison below is
   * never reached rather than being waived. This asserts the withdrawal, because an escape hatch is
   * exactly the kind of thing that gets re-added by someone fixing the same symptom again.
   */
  assert.ok(
    !/allowAccountChange/.test(AUTHORITY_CODE),
    "the integration authority has NO account-change permission parameter",
  );
  /*
   * SUITE-RECOVERY-1: 20811052 extracted the comparison into `isAccountChange` (the same predicate,
   * now shared with the Google and Instagram grant binders). Both halves are pinned: the helper's
   * body, and its unconditional use in the authority.
   */
  assert.match(
    AUTHORITY_CODE,
    /export function isAccountChange\(boundAccountId: string \| null, observedAccountId: string \| null\): boolean \{\s*return boundAccountId !== null && boundAccountId !== observedAccountId;\s*\}/,
    "the account-change rule is exactly: a bound account that differs from the observed one",
  );
  assert.match(
    AUTHORITY_CODE,
    /if \(isAccountChange\(current\.externalAccountId, facts\.externalAccountId\)\) \{\s*return \{ status: "refused", reason: "account-changed" \} as const;/,
    "…and the refusal is unconditional on any caller-supplied permission",
  );
}

/* ── 1c · a switch replaces a connection, it does not rebind one ───────────── */

function aSwitchBuildsANewRowAndRetiresTheOldOneLast(): void {
  /*
   * THE START ROUTE MUST NOT REUSE THE ACTIVE ROW FOR A SWITCH. Reusing it is the released defect:
   * the callback then verified a different account against a row that already named one, and the
   * integration authority refused — correctly — with `account-changed`.
   */
  assert.match(
    START_CODE,
    /const active = instagram\.find\(\(c\) => c\.externalAccountId !== null\)/,
    "the start route identifies the incumbent by it having an account",
  );
  assert.match(
    START_CODE,
    /const replacing = switchAccount && active !== undefined/,
    "…and only a switch WITH an incumbent is a replacement",
  );
  assert.match(
    START_CODE,
    /supersedesIntegrationId = active\.integrationId/,
    "…which records the incumbent as the row to retire",
  );

  /*
   * ORDER IS THE WHOLE PROPERTY, and it is compared at the CALL SITES. The incumbent may only be
   * retired AFTER the replacement has been recorded — that is what makes a failed switch harmless.
   * An import-position comparison would prove nothing about execution order.
   */
  /* INSTAGRAM-OAUTH-INTEGRITY-AUDIT-1: the record now happens inside `commitInstagramGrant`. */
  const recordAt = CALLBACK_CODE.indexOf("await commitInstagramGrant(");
  const retireAt = CALLBACK_CODE.indexOf("retireSupersededConnection(tenant, supersedes");
  assert.ok(recordAt > 0, "the record call site was located");
  assert.ok(retireAt > 0, "the retire call site was located");
  assert.ok(
    recordAt < retireAt,
    "the replacement is RECORDED before the incumbent is retired — never the other way round",
  );

  /*
   * AND THE RETIREMENT IS GUARDED BY THE RECORD SUCCEEDING. Without this, a refused recording would
   * fall through and retire a working connection in exchange for nothing.
   */
  const between = CALLBACK_CODE.slice(recordAt, retireAt);
  assert.match(
    between,
    /if \(recorded !== "connected"\) return outcome\(recorded\)/,
    "a refused recording returns before anything is retired",
  );

  /* No second lifecycle authority was created to do this. */
  assert.match(
    LIFECYCLE_CODE,
    /export async function retireSupersededConnection/,
    "the targeted retirement lives in the existing lifecycle module",
  );
  assert.ok(
    !/\bdb\.(insert|update|delete)\b|drizzle-orm/.test(LIFECYCLE_CODE),
    "…which still owns no table and writes nothing itself",
  );
}

function theTenantAndIntegrationStillComeFromTheServer(): void {
  assert.match(START_CODE, /await resolveTenantContext\(\)/, "the tenant comes from the session");
  assert.ok(
    !/searchParams\.get\("(tenant|tenantId|integration|integrationId|scope|redirect_uri)"\)/.test(
      START_CODE,
    ),
    "no authoritative value is ever read from the query string",
  );
  /*
   * The state is still minted over all three bindings. The pin used to require the argument to be
   * EXACTLY those three and nothing else; the switch intent is now a fourth field inside the same
   * signature, so the pin names the three it cares about instead of forbidding a fourth. What stops
   * a fourth field from being something dangerous is the census in
   * `theSwitchIntentTravelsOnlyInsideTheSignature`, not the shape of this literal.
   */
  const mintArgs = /mintInstagramOAuthState\(\s*\{([^}]*)\}/.exec(START_CODE)?.[1] ?? "";
  assert.ok(mintArgs.length > 0, "the mint call was located");
  for (const binding of ["tenantId: tenant.tenantId", "sessionReference", "integrationId"]) {
    assert.ok(
      mintArgs.includes(binding),
      `the signed state still binds ${binding} — tenant, session and integration are unchanged`,
    );
  }
}

function theCallbackStillFailsClosed(): void {
  const cb = codeOf(read(CALLBACK));
  assert.match(cb, /await resolveTenantContext\(\)/, "the callback re-resolves the tenant");
  assert.match(cb, /if \(!verified\.ok\) return outcome\("invalid-state"\)/, "state failure is closed");
  /*
   * THE STATE IS VERIFIED BEFORE THE CODE IS EXCHANGED — order is the property, and it is compared
   * at the CALL SITES. Comparing bare identifiers compared their IMPORT positions instead, where
   * the two happen to appear in the opposite order; that check would have failed on a correct file
   * and passed on a reordered import block, which is precisely backwards.
   */
  const verifyAt = cb.indexOf("= verifyInstagramOAuthState(");
  const exchangeAt = cb.indexOf("await exchangeAuthorizationCode(");
  assert.ok(verifyAt > 0 && exchangeAt > 0, "both call sites were located");
  assert.ok(verifyAt < exchangeAt, "state verification precedes the code exchange");
}

/* ── 2 · the disconnect action ─────────────────────────────────────────────── */

function theDisconnectActionAcceptsNothingFromTheBrowser(): void {
  assert.match(
    ACTION_CODE,
    /export async function disconnectInstagramAction\(\): Promise<void>/,
    "the action takes NO parameters — there is nothing to forge",
  );
  assert.ok(!/formData/.test(ACTION_CODE), "it reads no form data");
  assert.ok(
    !/(tenantId|integrationId|credentialId)\s*[:=]\s*(input|params|formData)/.test(ACTION_CODE),
    "no authoritative id is taken from a caller",
  );
  assert.match(ACTION_CODE, /await resolveTenantContext\(\)/, "the tenant comes from the session");
  /* The action names a PROVIDER, never an integration — the row is re-derived one layer down. */
  assert.match(
    ACTION_CODE,
    /disconnectProviderConnection\(tenant, INSTAGRAM_PROVIDER_KEY\)/,
    "the action passes the tenant and a provider key, and nothing else",
  );
  assert.match(
    LIFECYCLE_CODE,
    /listing\.connections\.filter\(/,
    "the connection is still re-derived from the tenant's own listing",
  );

  /*
   * ── THE BUTTON'S ENTRY POINT STILL HAS NOWHERE TO PUT AN ID ─────────────
   *
   * This assertion used to read "the lifecycle module exposes no integration-id parameter", and
   * that is no longer true of the MODULE: `retireSupersededConnection` takes one, because an
   * account switch must retire the specific row it replaced, and by that moment "the active one" is
   * ambiguous — the replacement is active too.
   *
   * The property that actually protected the tenant was never module-wide. It was that the
   * BROWSER-FACING path has no parameter to forge. So the assertion is narrowed to that path
   * instead of being deleted, and the id-taking sibling is pinned to the one caller that may aim
   * it: the callback, from the signed state.
   */
  const buttonPath = LIFECYCLE_CODE.slice(
    LIFECYCLE_CODE.indexOf("export async function disconnectProviderConnection"),
    LIFECYCLE_CODE.indexOf("export async function retireSupersededConnection"),
  );
  assert.ok(buttonPath.length > 0, "both lifecycle entry points were located");
  assert.ok(
    !/integrationId\??:/.test(buttonPath),
    "the disconnect path still accepts no integration id — a forged one cannot be expressed",
  );
  assert.match(
    ACTION_CODE,
    /disconnectProviderConnection\(/,
    "…and the server action calls that path, not the targeted one",
  );
  assert.ok(
    !/retireSupersededConnection|discardSwitchCandidate/.test(ACTION_CODE + PAGE_CODE),
    "no browser surface reaches the id-taking retirement",
  );
}

/**
 * THE CREDENTIAL AUTHORITY IS UNREACHABLE FROM `src/app`, AND THAT IS A RELEASED RULE.
 *
 * INT-2 names exactly two exempt files — the Google and Instagram OAuth callbacks — because they
 * hold tokens a provider has just issued. The disconnect surface is not one of them and must not
 * become one: "a surface that could reach the vault would eventually render it."
 */
function theSurfaceCannotReachTheVault(): void {
  for (const [label, code] of [
    ["action", ACTION_CODE],
    ["page", PAGE_CODE],
  ] as const) {
    assert.ok(
      !code.includes("integration-credentials"),
      `${label} must not import the credential authority from src/app`,
    );
    assert.ok(!code.includes("secret-encryption"), `${label} must not import the cipher`);
  }
}

function itComposesTheTwoReleasedAuthoritiesAndCreatesNeither(): void {
  for (const authority of ["revokeCredential", "disconnectConnection", "listCredentialMetadata"]) {
    assert.ok(
      LIFECYCLE_CODE.includes(authority),
      `the lifecycle module calls the released ${authority}`,
    );
  }
  /* It writes nothing itself: no schema import, no insert/update/delete. */
  assert.ok(
    !/from "@\/db\/schema/.test(LIFECYCLE_CODE),
    "the lifecycle module names no table — both writes belong to their owning authority",
  );
  for (const forbidden of [".insert(", ".update(", ".delete("]) {
    assert.ok(
      !LIFECYCLE_CODE.includes(forbidden),
      `the lifecycle module performs no ${forbidden} of its own`,
    );
  }
  /*
   * CONNECTION-AUTHORITY-1 replaced "no transaction of its own" with something stronger. Two
   * transactions let a callback store a token between them, on a connection then called ended. So the
   * module opens exactly ONE, and asks for authority and holds the row before either write.
   */
  assert.equal(LIFECYCLE_CODE.split(".transaction(").length - 1, 1, "the ending is one transaction");
  const order = ["await holdConnectionAuthorityWithin(", "await lockConnectionWithin(", "await revokeCredential(", "await disconnectConnection("]
    .map((call) => LIFECYCLE_CODE.indexOf(call));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), "authority, then the row, then the secrets, then the lifecycle");
}

function theSecretIsRevokedBeforeTheLifecycleMoves(): void {
  /*
   * ORDER IS THE WHOLE SAFETY ARGUMENT. Ending the connection first would leave a row that says
   * `disconnected` while a live, decryptable provider token remains — a human told one thing while
   * the secret is still spendable.
   */
  /* CALL SITES, not imports — the same trap as the callback ordering check above. */
  const revokeAt = LIFECYCLE_CODE.indexOf("await revokeCredential(");
  const disconnectAt = LIFECYCLE_CODE.indexOf("await disconnectConnection(");
  assert.ok(revokeAt > 0 && disconnectAt > 0, "both call sites were located");
  assert.ok(revokeAt < disconnectAt, "credentials are revoked BEFORE the connection transitions");
  assert.match(
    LIFECYCLE_CODE,
    /filter\(\(c\) => c\.live\)/,
    "every LIVE credential is revoked, not merely the newest",
  );
}

function itClaimsNoProviderSideRevocation(): void {
  /*
   * Hebun implements no Instagram deauthorization call, so the surface must not imply one. This is
   * asserted on the RENDERED page text, not on the module that documents the limitation.
   */
  assert.match(
    PAGE_CODE,
    /does not remove Hebun from your Instagram account/i,
    "the surface states that the Instagram-side authorization is untouched",
  );
  /*
   * NARROWED TO A META ENDPOINT. A bare `/permissions` scan flagged the public privacy page and the
   * Governance permission matrix — neither of which is a provider call. The rule is about reaching
   * META to revoke, so the pattern names Meta's own hosts.
   */
  const deauth = collect("src").filter((f) => {
    const code = codeOf(read(f));
    return (
      /(graph\.instagram\.com|graph\.facebook\.com|instagram\.com)[^"'`]*\/(permissions|revoke)/i.test(code) ||
      /deauthoriz/i.test(code)
    );
  });
  assert.deepEqual(deauth, [], "no module calls an Instagram deauthorization endpoint");
}

function historyIsNotTouched(): void {
  for (const code of [ACTION_CODE, LIFECYCLE_CODE]) {
    for (const forbidden of ["provider_observations", "providerObservations", "knowledge"]) {
      assert.ok(
        !code.toLowerCase().includes(forbidden.toLowerCase()),
        `disconnect must not reach ${forbidden} — stored history stays true`,
      );
    }
  }
}

/* ── 3 · the surface ───────────────────────────────────────────────────────── */

function disconnectIsASubmitAndNotALink(): void {
  /*
   * A GET that ends a grant would be followed by a prefetch, a crawler or a back button. The
   * control must be a form submit.
   */
  assert.match(PAGE_CODE, /<form action=\{disconnectInstagramAction\}/, "disconnect posts a form");
  assert.ok(
    !/href="[^"]*disconnect/.test(PAGE_CODE),
    "there is no disconnect link — only a submit",
  );
  /* And the switch control IS a link, because starting an OAuth flow is a safe navigation. */
  assert.match(
    PAGE_CODE,
    /href="\/api\/integrations\/instagram\/start\?switch=1"/,
    "connect-a-different-account navigates to the released ceremony",
  );
}

function disconnectableIsNotTheNegationOfConnectable(): void {
  const model = codeOf(read(MODEL));
  /*
   * They answer different questions and genuinely disagree: `degraded` is not connectable AND is
   * disconnectable; `ended` is connectable and NOT disconnectable. A surface that used `!connectable`
   * would offer a control the released authority refuses.
   */
  assert.match(model, /disconnectable: true/, "some states are disconnectable");
  assert.match(model, /disconnectable: false/, "and terminal ones are not");
  assert.ok(
    !/disconnectable: !connectable/.test(model),
    "disconnectable is derived per state, never as the negation of connectable",
  );
  /* Terminal states must not offer it — the authority refuses a second transition. */
  const ended = model.slice(model.indexOf('case "revoked":'));
  assert.match(
    ended.slice(0, 400),
    /state: "ended", connectable: true, disconnectable: false/,
    "an already-ended connection offers no disconnect",
  );
}

function noSecretReachesTheSurface(): void {
  for (const [label, code] of [
    ["page", PAGE_CODE],
    ["action", ACTION_CODE],
    ["model", codeOf(read(MODEL))],
    ["lifecycle", LIFECYCLE_CODE],
  ] as const) {
    for (const forbidden of [
      "plaintext",
      "ciphertext",
      "accessToken",
      "clientSecret",
      "withDecryptedSecret",
      "secret",
    ]) {
      assert.ok(
        !code.includes(forbidden),
        `${label} must never name credential material — found ${forbidden}`,
      );
    }
    assert.ok(!/console\.(log|info|warn|error)/.test(code), `${label} logs nothing`);
  }
}

/* ── 4 · nothing else on the page moved ────────────────────────────────────── */

function theReleasedCeremonyIsUnchangedForAFirstConNection(): void {
  /* A first connect still uses the plain start URL — no forced re-auth where none is wanted. */
  assert.match(
    PAGE_CODE,
    /href="\/api\/integrations\/instagram\/start"\s*\n?\s*prefetch=\{false\}/,
    "the first-connect control still points at the unmodified ceremony",
  );
}

function main(): void {
  forceReauthIsOptOutByDefault();
  theSwitchFlagCannotWidenAnything();
  theSwitchIntentTravelsOnlyInsideTheSignature();
  aSwitchBuildsANewRowAndRetiresTheOldOneLast();
  theTenantAndIntegrationStillComeFromTheServer();
  theCallbackStillFailsClosed();
  theDisconnectActionAcceptsNothingFromTheBrowser();
  theSurfaceCannotReachTheVault();
  itComposesTheTwoReleasedAuthoritiesAndCreatesNeither();
  theSecretIsRevokedBeforeTheLifecycleMoves();
  itClaimsNoProviderSideRevocation();
  historyIsNotTouched();
  disconnectIsASubmitAndNotALink();
  disconnectableIsNotTheNegationOfConnectable();
  noSecretReachesTheSurface();
  theReleasedCeremonyIsUnchangedForAFirstConNection();
  console.log("Instagram account lifecycle firewall checks passed");
}

main();
