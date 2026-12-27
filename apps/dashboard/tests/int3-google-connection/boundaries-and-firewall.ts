/*
 * INT-3 — STRUCTURAL BOUNDARIES AROUND THE FIRST REAL PROVIDER.
 *
 * These prove claims about what does NOT exist and what cannot be reached: no second place that
 * talks to Google, no Drive/Calendar/Admin scope, no write capability, no logging on the token
 * path, no client secret in the vault, no tenant id taken from a request, and no new authority.
 *
 * No database. No network. Source inspection plus the real import graph.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import {
  GOOGLE_REQUESTED_SCOPES,
  GOOGLE_REQUIRED_GRANTED_SCOPES,
  coversRequiredScopes,
} from "../../src/features/provider-google/contracts";
import {
  PROVIDER_CATALOG,
  findProviderDefinition,
  listConnectableProviders,
} from "../../src/features/provider-catalog/catalog";
import { I1_PRODUCIBLE_STATES } from "../../src/features/integration-authority/contracts";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");
const codeOf = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
/** Comments AND string literals removed — a guard must read code, not honest prose. */
const codeOnly = (s: string) =>
  codeOf(s).replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/'(?:[^'\\]|\\.)*'/g, "''");

const GOOGLE = "src/features/provider-google";
const TRANSPORT = `${GOOGLE}/google-transport.server.ts`;
const START = "src/app/api/integrations/google/start/route.ts";
const CALLBACK = "src/app/api/integrations/google/callback/route.ts";

function collect(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = path.join(dir, e.name);
    return e.isDirectory() ? collect(rel) : /\.tsx?$/.test(e.name) ? [rel] : [];
  });
}

function resolveImport(spec: string, from: string): string | null {
  const base = spec.startsWith("@/")
    ? path.join("src", spec.slice(2))
    : spec.startsWith(".")
      ? path.join(path.dirname(from), spec)
      : null;
  if (!base) return null;
  for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const candidate = base + ext;
    if (existsSync(path.join(ROOT, candidate)) && statSync(path.join(ROOT, candidate)).isFile()) {
      return candidate;
    }
  }
  return null;
}

function reachableFrom(entry: string): Set<string> {
  const seen = new Set<string>();
  const stack = [entry];
  while (stack.length > 0) {
    const file = stack.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    for (const match of codeOf(read(file)).matchAll(/from\s+"([^"]+)"/g)) {
      const target = resolveImport(match[1]!, file);
      if (target) stack.push(target);
    }
  }
  return seen;
}

function main(): void {
  /* ── 1. EXACTLY ONE MODULE TALKS TO GOOGLE ───────────────────────────────── */
  {
    /*
     * ENDPOINT hosts, not scope strings. `https://www.googleapis.com/auth/userinfo.email` is a
     * SCOPE — it names a permission, not somewhere to send a request — and the catalog legitimately
     * contains it. Matching it here would have flagged the frozen provider definition as a network
     * caller, which is the kind of false positive that gets a guard suppressed rather than fixed.
     */
    const callers = collect("src")
      .filter((f) =>
        /accounts\.google\.com|oauth2\.googleapis\.com|openidconnect\.googleapis\.com/.test(
          codeOf(read(f)),
        ),
      )
      .map((f) => f.replace(/\\/g, "/"))
      .sort();
    assert.deepEqual(
      callers,
      [`${GOOGLE}/contracts.ts`],
      "ONE file may name a Google endpoint, and it is the frozen constants module — the transport " +
        "imports them rather than spelling a host, so no caller can point it elsewhere",
    );

    /* And only the transport performs network I/O at all. */
    const fetchers = collect(GOOGLE)
      .filter((f) => /\bfetch\(|doFetch\(/.test(codeOnly(read(f))))
      .map((f) => f.replace(/\\/g, "/"));
    assert.deepEqual(fetchers, [TRANSPORT], "exactly one module may reach the network");

    /*
     * NO ENDPOINT CROSSES THE MODULE BOUNDARY. The internal helper takes an `endpoint` argument and
     * that is fine — what matters is that no EXPORTED signature and no dependency field lets a
     * caller choose one, which is how R3B's configurable endpoint became an arbitrary-URL hole.
     */
    const transportSource = read(TRANSPORT);
    const depsInterface = transportSource.slice(
      transportSource.indexOf("export interface GoogleTransportDeps"),
      transportSource.indexOf("}", transportSource.indexOf("export interface GoogleTransportDeps")),
    );
    for (const forbidden of ["endpoint", "baseUrl", "url", "host"]) {
      assert.ok(
        !new RegExp(`\\b${forbidden}\\s*\\??:`).test(depsInterface),
        `GoogleTransportDeps must not let a caller choose a "${forbidden}"`,
      );
    }
    for (const exported of ["exchangeAuthorizationCode", "refreshAccessToken", "fetchGoogleIdentity", "revokeGoogleToken"]) {
      const at = transportSource.indexOf(`export async function ${exported}`);
      assert.ok(at > 0, `${exported} must exist`);
      const signature = transportSource.slice(at, transportSource.indexOf("{", transportSource.indexOf(")", at)));
      assert.ok(
        !/endpoint|baseUrl|\burl\b/.test(signature),
        `${exported} must not accept an endpoint — the constants are the only targets`,
      );
    }
    /*
     * ── AMENDED BY INT-4: THE PROPERTY, NOT THE SPELLING ────────────────────
     *
     * This asserted that every `doFetch(X)` names a `GOOGLE_*` constant directly. That was exact
     * while every call was a bare endpoint. INT-4's Drive listing needs QUERY PARAMETERS —
     * `pageSize`, the `fields` projection, `pageToken` — so its target is a `URL` built FROM the
     * constant, and the old shape check would have refused a call that satisfies the rule it
     * exists to enforce.
     *
     * The rule was never "the argument is spelled like a constant". It is "no host in this file
     * comes from anywhere but the frozen constants". So that is now what is checked, three ways:
     * no URL literal exists here at all, every `new URL(...)` is constructed from a `GOOGLE_*`
     * constant, and every call target is either a constant or one of those URLs.
     */
    const transportCode = codeOnly(transportSource);

    /* 2a. No URL may be written in this file. The endpoints live in `contracts.ts`. */
    assert.ok(
      !/["'`]https?:\/\//.test(transportCode),
      "the transport contains no URL literal — every endpoint is a frozen constant",
    );

    /* 2b. Every URL object is built from a frozen constant. */
    const urlBuilds = [...transportCode.matchAll(/new URL\(\s*([A-Za-z_][A-Za-z0-9_]*)/g)].map(
      (m) => m[1]!,
    );
    for (const built of urlBuilds) {
      assert.ok(
        built.startsWith("GOOGLE_"),
        `every URL must be built from a frozen endpoint constant — found "${built}"`,
      );
    }

    /* 2c. Every call target is a frozen constant, or a URL proved above to be built from one. */
    const urlLocals = new Set(
      [...transportCode.matchAll(/const\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*new URL\(/g)].map(
        (m) => m[1]!,
      ),
    );
    const targets = [
      ...transportCode.matchAll(/(?:postForm|doFetch)\(\s*([A-Za-z_][A-Za-z0-9_]*)/g),
    ]
      .map((m) => m[1]!)
      .filter((name) => name !== "endpoint");
    assert.ok(targets.length > 0, "there is at least one network call to check");
    for (const target of targets) {
      assert.ok(
        target.startsWith("GOOGLE_") || urlLocals.has(target),
        `every call must target a frozen endpoint constant — found "${target}"`,
      );
    }

    /*
     * 2d. INT-4 IS METADATA-ONLY, AND THE TRANSPORT CANNOT REACH CONTENT.
     *
     * `alt=media` is Drive's content-download switch. Its absence here, together with the absence
     * of any download endpoint constant, is what makes "no file content is read" a property of
     * the code rather than a promise in a comment. Google enforces it too — the granted scope
     * cannot download — but two independent reasons are the point.
     */
    assert.ok(!/alt["'`\s]*[:=,]?\s*["'`]?media/.test(transportCode), "no content download is requested");
    assert.ok(!/webContentLink|exportLinks|downloadUrl/.test(transportCode), "no content link is read");
  }

  /* ── 2. NOTHING ON THE TOKEN PATH LOGS ───────────────────────────────────── */
  {
    for (const file of collect(GOOGLE).concat([START, CALLBACK])) {
      const code = codeOnly(read(file));
      for (const forbidden of ["console.", "logger.", "telemetry", "captureException"]) {
        assert.ok(
          !code.includes(forbidden),
          `${file} handles tokens and must not log — found "${forbidden}"`,
        );
      }
    }
  }

  /* ── 3. THE DEPLOYMENT SECRET NEVER ENTERS THE TENANT VAULT ──────────────── */
  {
    /*
     * The two secret classes must not meet. A client secret in `integration_credentials` would put
     * a deployment credential in a tenant's backup; a tenant refresh token in env would put every
     * tenant's secret in one variable.
     */
    for (const file of collect(GOOGLE)) {
      const code = codeOnly(read(file));
      if (/storeCredential|replaceCredential/.test(code)) {
        assert.ok(
          !/plaintext:\s*[^,]*(clientSecret|stateSecret)/.test(code),
          `${file} must never store a DEPLOYMENT secret as a tenant credential`,
        );
      }
    }
    const credentials = codeOnly(read("src/features/integration-credentials/credential-repository.server.ts"));
    for (const forbidden of ["clientSecret", "GOOGLE_OAUTH", "stateSecret"]) {
      assert.ok(
        !credentials.includes(forbidden),
        `the credential authority must not know about Hebun's Google application — found "${forbidden}"`,
      );
    }
  }

  /* ── 4. THE ROUTES TRUST NOTHING FROM THE REQUEST BUT THE FACT OF IT ─────── */
  {
    const start = codeOnly(read(START));
    const callback = codeOnly(read(CALLBACK));

    /* The tenant comes from the session, always. */
    for (const [label, code] of [["start", start], ["callback", callback]] as const) {
      assert.ok(/resolveTenantContext\(\)/.test(code), `${label} must resolve the tenant from the session`);
      assert.ok(
        !/searchParams\.get\(\s*''\s*\)/.test(code) && !/tenantId\s*=\s*params/.test(code),
        `${label} must never take a tenant from the request`,
      );
    }

    /* The redirect URI is configuration, never a header. */
    for (const forbidden of ["headers()", "x-forwarded-host", "request.headers", "req.headers", "nextUrl.origin", "nextUrl.host"]) {
      assert.ok(!start.includes(forbidden), `start must not derive anything from headers — "${forbidden}"`);
      assert.ok(!callback.includes(forbidden), `callback must not derive anything from headers — "${forbidden}"`);
    }
    assert.ok(/config\.redirectUri/.test(start), "start sends the CONFIGURED redirect URI");

    /*
     * ORDER IS THE SECURITY PROPERTY: the state is verified before the code is exchanged. Asserted
     * by position, because a callback that exchanges first has already spent the code by the time
     * it discovers the request was forged.
     */
    /*
     * SCOPED TO THE HANDLER BODY. A module-wide `indexOf` matches the IMPORT lines, whose order is
     * alphabetical and has nothing to do with execution — the assertion would then pass or fail for
     * a reason unrelated to the guard, which this repository has been bitten by before.
     */
    const bodyAt = callback.indexOf("export async function GET");
    assert.ok(bodyAt > 0, "the callback must expose a GET handler");
    const body = callback.slice(bodyAt);
    const stateAt = body.indexOf("verifyOAuthState");
    const exchangeAt = body.indexOf("exchangeAuthorizationCode");
    assert.ok(stateAt > 0 && exchangeAt > 0, "the callback must do both");
    assert.ok(stateAt < exchangeAt, "state MUST be verified before an authorization code is exchanged");

    /*
     * PKCE, with S256 rather than `plain`. Read from the RAW source: the parameter names live in
     * string literals, which `codeOnly` deliberately strips.
     */
    const startRaw = read(START);
    assert.ok(/code_challenge_method/.test(startRaw), "the authorization request must carry PKCE");
    assert.ok(/"S256"/.test(startRaw), "and S256, never `plain`");
    assert.ok(!/"plain"/.test(startRaw));
    assert.ok(/access_type/.test(startRaw) && /"offline"/.test(startRaw), "offline, or no refresh token exists");
  }

  /* ── 5. LEAST PRIVILEGE — NO DRIVE, NO CALENDAR, NO ADMIN ────────────────── */
  {
    /*
     * ── AMENDED BY INT-4 ────────────────────────────────────────────────────
     *
     * INT-3 banned every Drive string because INT-3 read no Drive. INT-4 reads Drive METADATA, so
     * a blanket ban would now forbid the released capability. What survives — and is what the pin
     * was always for — is LEAST PRIVILEGE: the base request is still identity-only, the ONLY
     * Drive scope anywhere is the metadata-readonly one, and Calendar, Gmail, Admin SDK and
     * Sheets remain banned outright.
     */
    assert.deepEqual([...GOOGLE_REQUESTED_SCOPES], ["openid", "email", "profile"], "the BASE request is still identity-only");

    /*
     * ── THE DRIVE SCOPE ALLOWLIST, EXTENDED BY KID-1 ─────────────────────────
     *
     * INT-3 permitted exactly one Drive scope to appear anywhere in these directories, and that
     * was right while one existed. KID-1 added a content capability, which needs
     * `drive.readonly` — a RESTRICTED scope Google describes as "view and download all your Drive
     * files", requested only through the closed capability→scope map and only on its own consent.
     *
     * The list stays an ALLOWLIST of exactly two, which is what this assertion defends: a third
     * Drive scope cannot appear without somebody adding it here. `drive`, `drive.appdata`,
     * `drive.metadata` (read-write) and every other sibling remain refused, and the non-Drive
     * product scopes below are untouched.
     */
    /*
     * ── EXTENDED AGAIN BY THE GOOGLE LEAST-PRIVILEGE ADAPTATION ──────────────
     *
     * `drive.file` joins the allowlist as the THIRD and NARROWEST entry, and it is the one the
     * product intends to use in production: Google classifies it NON-SENSITIVE, and it grants
     * access only to files a user hands the app through the Google Picker.
     *
     * INT-3 banned this string outright, and its reason was real and is not dismissed: `drive.file`
     * is WRITE-CAPABLE for files the app itself created. That concern is now asserted by MECHANISM
     * immediately below rather than by forbidding the word — Hebun issues no Drive write of any
     * kind, and every Google capability declares an empty write set. A string ban could only ever
     * prove the scope was not named; the assertions below prove no write can happen.
     */
    const ALLOWED_DRIVE_SCOPES = [
      "https://www.googleapis.com/auth/drive.metadata.readonly",
      "https://www.googleapis.com/auth/drive.readonly",
      "https://www.googleapis.com/auth/drive.file",
    ];
    for (const file of collect(GOOGLE).concat(collect("src/features/provider-catalog"))) {
      const code = read(file);
      for (const forbidden of ["auth/calendar", "admin.directory", "auth/gmail", "auth/spreadsheets", "auth/contacts", "auth/documents"]) {
        assert.ok(!code.includes(forbidden), `${file} must not request "${forbidden}"`);
      }
      /* Every Drive scope occurrence must be one of the two allowed — never a wider sibling. */
      for (const found of code.match(/https:\/\/www\.googleapis\.com\/auth\/drive[A-Za-z.]*/g) ?? []) {
        assert.ok(ALLOWED_DRIVE_SCOPES.includes(found), `${file} may name only an allowlisted Drive scope, found ${found}`);
      }
      /* The remaining write-bearing Drive scopes stay banned outright — none is on any path. */
      for (const forbidden of ["auth/drive.appdata", "auth/drive.scripts"]) {
        assert.ok(!code.includes(forbidden), `${file} must not name the write-capable "${forbidden}"`);
      }
    }
    /*
     * ── HEBUN ISSUES NO DRIVE WRITE, PROVED BY MECHANISM ─────────────────────
     *
     * This is what replaces INT-3's ban on the `drive.file` string, and it is stronger: a scope
     * that permits writing app-created files is harmless while nothing can perform a write.
     *
     * 1. EVERY non-GET request in the Google transport goes through ONE helper, `postForm`, and
     *    every one of its call sites targets an OAuth endpoint constant — the token exchange and
     *    the revocation. No Drive URL is ever posted, patched, put or deleted.
     * 2. EVERY Google capability in the catalog declares an EMPTY write scope set, which the
     *    availability seam reads as "no write capability exists" rather than vacuously satisfied.
     */
    {
      const whole = read("src/features/provider-google/google-transport.server.ts");
      /*
       * YOUTUBE-WRITE-2's governed YouTube upload (one session POST, byte PUTs) lives in this module
       * because it is the one place inside the Google provider that talks to Google. It is a YouTube
       * write under its own tests, not a Drive call, so it is sliced out and this pin keeps meaning
       * exactly "no Drive URL is ever posted, patched, put or deleted".
       */
      const ytStart = whole.indexOf("export interface YouTubeUploadInput");
      const ytEnd = whole.indexOf("export async function readDriveFileImage");
      const transport = ytStart >= 0 && ytEnd > ytStart ? whole.slice(0, ytStart) + whole.slice(ytEnd) : whole;
      const postTargets = [...transport.matchAll(/postForm\(\s*([A-Z_]+)/g)].map((m) => m[1]!);
      assert.ok(postTargets.length > 0, "the transport does post something — this pin is not vacuous");
      assert.deepEqual(
        [...new Set(postTargets)].sort(),
        ["GOOGLE_REVOKE_ENDPOINT", "GOOGLE_TOKEN_ENDPOINT"],
        "the only non-GET requests are the OAuth token exchange and revocation — never a Drive call",
      );
      for (const method of ['method: "POST"', 'method: "PATCH"', 'method: "PUT"', 'method: "DELETE"']) {
        const occurrences = transport.split(method).length - 1;
        assert.ok(
          method === 'method: "POST"' ? occurrences === 1 : occurrences === 0,
          `the transport declares no ${method} beyond the single form post`,
        );
      }

      const google = findProviderDefinition("google-workspace")!;
      const capabilities = Object.keys(google.capabilityScopes);
      assert.ok(capabilities.length > 0, "Google declares capabilities — this pin is not vacuous");
      for (const capability of capabilities) {
        assert.deepEqual(
          [...google.capabilityScopes[capability]!.write],
          [],
          `${capability} must declare no write scope — Drive write is a phase away, not a scope away`,
        );
      }
    }

    /* Required scopes are compared in GOOGLE'S spelling, not in the short form Hebun requests. */
    assert.ok(GOOGLE_REQUIRED_GRANTED_SCOPES.every((s) => s === "openid" || s.startsWith("https://")));
    assert.ok(!coversRequiredScopes(["openid", "email", "profile"]), "the short form is NOT the grant");
    assert.ok(coversRequiredScopes([...GOOGLE_REQUIRED_GRANTED_SCOPES]));
  }

  /* ── 6. THE CATALOG OFFERS ONE PROVIDER, AND NO CAPABILITY ───────────────── */
  {
    /*
     * ── AMENDED BY GITHUB-2 ────────────────────────────────────────────────
     *
     * The rule this pin defends is unchanged and is not a count: a provider may be listed only
     * when the code to connect it genuinely exists. INT-3 earned Google's entry by building an
     * OAuth flow, a credential store and a verifier; GITHUB-2 earned GitHub's by building an
     * installation verifier that asks GitHub, authenticated as the App, what an installation id
     * names. GITHUB-1 deliberately shipped WITHOUT the entry for exactly this reason.
     *
     * So the list grows by one, named explicitly, and a third entry still has to justify itself
     * here.
     */
    assert.deepEqual(
      listConnectableProviders().map((d) => d.providerKey),
      /*
       * INSTAGRAM earned its entry the same way: a released transport with one GET and one
       * closed operation, a released read, a dispatch branch, and a firewall that asserts it
       * can never publish, comment or reach a Facebook Page. A FOURTH entry still has to
       * justify itself here.
       */
      /* GOOGLE-CAPABILITY-SCOPE-REPAIR-1: YouTube OAuth is its own Google connection definition. */
      /* P5 BYOK slice 1: the tenant's own Anthropic key (credential-only, capability not yet executable). */
      ["google-workspace", "google-youtube", "github-organization", "youtube", "instagram", "anthropic"],
      "the real providers, and each only because it is genuinely implemented",
    );
    const google = PROVIDER_CATALOG[0]!;
    assert.equal(google.authMethod, "oauth2");
    /*
     * ── AMENDED BY INT-4 ────────────────────────────────────────────────────
     *
     * INT-3 pinned `capabilityScopes` EMPTY, because a listed capability would have offered a read
     * that phase could not perform. INT-4 performs one, so exactly one appears — and the pin
     * becomes the stronger statement: EXACTLY ONE capability, it is the metadata read, and its
     * WRITE SET IS EMPTY. An empty write set is now load-bearing: the availability seam reports
     * `writeCapable: false` for it, so no surface can claim Hebun may modify Drive.
     */
    /*
     * AMENDED BY KID-1: the Google definition now maps TWO capabilities — INT-4's metadata read and
     * KID-1's content read. The sentence the write-set comment above defends is unchanged and is
     * asserted separately: BOTH declare an empty write set, so no grant makes this connection
     * write-capable. Naming each capability keeps the diff saying WHICH one arrived.
     */
    /*
     * AMENDED BY THE GOOGLE LEAST-PRIVILEGE ADAPTATION: a THIRD capability, the per-file content
     * read, which is the one the production admission path uses. The sentence the write-set comment
     * above defends is unchanged and is asserted separately — ALL THREE declare an empty write set,
     * so no grant makes this connection write-capable. Naming each keeps the diff saying WHICH one
     * arrived, and the order is the definition's own.
     */
    assert.deepEqual(
      Object.keys(google.capabilityScopes),
      [
        "google.drive.metadata.read",
        "google.drive.content.read",
        "google.drive.file.content.read",
        /*
         * YOUTUBE-WRITE-1 added the YouTube channel identity read here; GOOGLE-CAPABILITY-SCOPE-REPAIR-1
         * moved it to the `google-youtube` definition, because Google refused Drive and YouTube
         * scopes in one request. The Workspace connection is the Drive family only.
         */
      ],
      "Google Workspace maps exactly the metadata read, the Drive-wide content read and the per-file content read",
    );
    const drive = google.capabilityScopes["google.drive.metadata.read"]!;
    assert.deepEqual(
      [...drive.read],
      ["https://www.googleapis.com/auth/drive.metadata.readonly"],
      "it needs exactly the metadata-readonly scope",
    );
    assert.deepEqual([...drive.write], [], "and declares NO write scope — Drive write is a phase away, not a scope away");
    /*
     * ── AMENDED BY GITHUB-2 ────────────────────────────────────────────────
     *
     * `github` leaves this list. The premise it encoded — "only Google was implemented" — was true
     * when INT-3 wrote it and stopped being true when GITHUB-2 built an installation verifier.
     * The rule itself is unchanged and is enforced where it belongs, in the I1 catalog firewall,
     * which now requires every catalog key to name an existing verifier file.
     *
     * This suite is INT-3's, so what it keeps asserting is the Google-shaped half: no OTHER vendor
     * has crept in beside the one this phase delivered.
     */
    for (const vendor of ["slack", "microsoft", "notion"]) {
      assert.ok(
        !PROVIDER_CATALOG.some((d) => d.providerKey.includes(vendor)),
        `nothing implements "${vendor}", so it may not be listed`,
      );
    }
    /* Still a frozen code authority: no database row can add one. */
    assert.ok(Object.isFrozen(PROVIDER_CATALOG) && Object.isFrozen(google));
  }

  /* ── 7. `connected` HAS EXACTLY ONE WRITER, AND `revoked` STILL HAS NONE ─── */
  {
    assert.ok(I1_PRODUCIBLE_STATES.includes("connected"), "INT-3 may produce connected");
    assert.ok(I1_PRODUCIBLE_STATES.includes("expired"), "and expired");
    assert.ok(
      !I1_PRODUCIBLE_STATES.includes("revoked"),
      "and NOT revoked — Google's invalid_grant cannot establish that the provider ended the grant",
    );

    const repository = codeOnly(read("src/features/integration-authority/integration-repository.server.ts"));
    const connectedWrites = [...repository.matchAll(/connectionState:\s*nextState/g)].length;
    assert.ok(connectedWrites > 0, "the lifecycle is written through nextState");
    assert.ok(
      !/connectionState:\s*""connected""/.test(repository.replace(/"/g, '""')),
      "no writer hard-codes connected outside the guarded path",
    );

    /*
     * ── ONE VERIFIED-WRITE CALLER PER PROVIDER, NAMED ──────────────────────
     *
     * The rule is not "one caller in the repository" — it is that every caller is a KNOWN
     * provider-acceptance seam, so a module that could mint `connected` cannot appear without a
     * reviewer seeing it here. INT-3 had one provider and the list had one entry; GITHUB-2 adds
     * its own acceptance seam, which is the second and is named.
     *
     * The list is exhaustive and compared with `deepEqual` on purpose: a new caller fails this
     * assertion rather than slipping in under a pattern.
     */
    const writers = collect("src")
      .filter((f) => codeOnly(read(f)).includes("recordVerifiedConnectionWithin("))
      .map((f) => f.replace(/\\/g, "/"))
      .sort();
    assert.deepEqual(
      writers,
      [
        "src/features/integration-authority/integration-repository.server.ts",
        /* P5 BYOK (B5): records `connected` only after Anthropic answered 200 for the entered key. */
        "src/features/provider-anthropic/verify-anthropic-key.server.ts",
        "src/features/provider-github/connect-installation.server.ts",
        /*
         * GOOGLE-OAUTH-FIRST-BIND-RACE-1 MOVED Google's seam out of the callback, unchanged in kind:
         * the callback now hands its grant to `commitGoogleGrant`, which stores the credential and
         * records the binding in ONE transaction, after Google's answer for that exact token.
         */
        "src/features/provider-google/bind-google-grant.server.ts",
        /*
         * The Instagram acceptance seam is the THIRD, named for the same reason: it can mint
         * `connected`, so a reviewer must see it. INSTAGRAM-OAUTH-INTEGRITY-AUDIT-1 moved it out of
         * the callback, unchanged in kind: `commitInstagramGrant` stores the credential and records
         * the binding in ONE transaction, after `/me` answered for that exact token.
         */
        "src/features/provider-instagram/bind-instagram-grant.server.ts",
      ].sort(),
      "every module that can record a verified connection is a named provider-acceptance seam",
    );
  }

  /* ── 8. THE VERIFIER IS NOT AN AUTHORITY ─────────────────────────────────── */
  {
    const graph = reachableFrom(`${GOOGLE}/verify-google-connection.server.ts`);
    for (const forbidden of [
      "src/features/action-authorization/",
      "src/features/action-execution/",
      "src/features/action-execution-live/",
      "src/features/governance-decision/",
      "src/features/governance-genesis/",
      "src/features/knowledge/",
      "src/features/command-overview/",
    ]) {
      const reached = [...graph].filter((f) => f.replace(/\\/g, "/").startsWith(forbidden));
      assert.deepEqual(reached, [], `the Google verifier must not reach ${forbidden}`);
    }
    for (const file of collect(GOOGLE)) {
      const code = codeOnly(read(file));
      for (const forbidden of ["mintPermit", "actionPermits", "consumeActionPermit", "resolveGovernanceAuthority"]) {
        assert.ok(!code.includes(forbidden), `${file} must not name "${forbidden}"`);
      }
    }
  }

  /* ── 9. COMMAND AND KNOWLEDGE ARE STILL NOT CONNECTION OWNERS ────────────── */
  {
    /*
     * ── AMENDED BY CMD-V2, AND STILL A BAN ON OWNERSHIP ──────────────────────
     *
     * The heading is the property: Command and Knowledge are not connection OWNERS. As written the
     * check enforced it by banning the STRING `integration-authority` anywhere in either surface,
     * which also banned reading the authority's answer — a stricter rule than the one the heading
     * states, and the one CMD-V2 has a reason to change.
     *
     * The Command Center now says which providers this organization has connected, and the only
     * honest source for that is the connection register itself. What it must still never do is own
     * a connection: no provider module, no credential module, no encryption, no writer, and no
     * provider-specific vocabulary that would let it draw a tile the register does not justify.
     *
     * So the ban keeps every clause it had, and admits exactly the writer-free read seam by name.
     * `provider-google` and `integration-credentials` remain forbidden outright — the second is the
     * credential authority, and no surface has any business naming it.
     */
    const READ_SEAM = /"@\/features\/integration-authority\/(contracts|integration-read\.server)"/;
    const foreign = collect("src/features/command-overview")
      .concat(collect("src/features/knowledge"))
      .concat(collect("src/components/command-overview"))
      .filter((f) => {
        const code = codeOf(read(f));
        const rawSpecifiers = [...read(f).matchAll(/from\s+("[^"]*integration-authority[^"]*")/g)].map((m) => m[1]);
        const reachesOnlyTheReadSeam =
          rawSpecifiers.length > 0 && rawSpecifiers.every((spec) => READ_SEAM.test(spec));
        return (
          code.includes("provider-google") ||
          code.includes("integration-credentials") ||
          (code.includes("integration-authority") && !reachesOnlyTheReadSeam)
        );
      });
    assert.deepEqual(foreign, [], "Command and Knowledge must not own or write a connection");

    /*
     * ── PIN AMENDED BY INT-3.1 ──────────────────────────────────────────────
     *
     * INT-3 pinned the Platform Integrations surface as "simulation-only", meaning: THIS phase does
     * not touch it. That was the right scope boundary for INT-3, which had no business editing a
     * released surface while building an OAuth flow.
     *
     * It stopped being the right rule the moment a real connection existed. Held literally, it
     * REQUIRED Platform → Integrations to keep deriving its connection claim from the offline
     * simulation catalog — which is exactly how the page came to state "No integration connected"
     * over a live, verified Google connection. A pin that mandates a simulation as the source of
     * product truth defends the defect.
     *
     * What survives, and is now asserted instead: the surface may RENDER the connection authority's
     * model, and may still not reach a secret or a provider. It performs no I/O of its own — the
     * page does the authorized read — so it cannot become a second connection authority.
     */
    const surface = read("src/components/platform-integrations/integrations-surface.tsx");
    const surfaceCode = codeOf(surface);
    assert.ok(
      !surfaceCode.includes("integration-credentials"),
      "the integrations surface must never reach the credential authority",
    );
    assert.ok(
      !surfaceCode.includes("provider-google"),
      "the integrations surface must never reach a provider transport",
    );
    assert.ok(
      !/\.server(\b|"|\/)/.test(surfaceCode),
      "the integrations surface performs no server I/O of its own",
    );
  }

  /* ── 10. NO WRITE CAPABILITY, NO SYNC, NO BACKGROUND WORK ────────────────── */
  {
    for (const forbidden of [
      "src/app/api/integrations/google/webhook",
      "src/features/integration-sync",
      "src/features/google-drive",
      "src/features/google-calendar",
    ]) {
      assert.ok(!existsSync(path.join(ROOT, forbidden)), `${forbidden} is not part of INT-3`);
    }
    /*
     * ── THE API TREE IS EXHAUSTIVE, AND GITHUB-2 ADDS ITS PAIR ─────────────
     *
     * The property worth keeping is that EVERY route handler in the repository is accounted for
     * here, so a webhook, a sync endpoint or a data-fetch route cannot appear without failing this
     * assertion. INT-3 had two; GITHUB-2 adds two more, and they are its installation pair.
     *
     * Still `deepEqual` against an exhaustive list — never a filter, never a prefix match — so the
     * next route to appear is a decision somebody has to record here.
     */
    const routes = collect("src/app/api").filter((f) => /route\.tsx?$/.test(f)).sort();
    assert.deepEqual(
      routes.map((f) => f.replace(/\\/g, "/")),
      [
        CALLBACK,
        START,
        /* AGENT-TASK-GRANT-1 — a person's own withdrawal, decided by session and Governance authority; no machine door. */
        "src/app/api/agent-task-grant/withdraw/route.ts",
        /* COMMERCIAL-ACTIVATION-1 — Stripe's webhook: a machine door authenticated by its signature, named not matched. */
        "src/app/api/billing/stripe/webhook/route.ts",
        "src/app/api/integrations/github/setup/route.ts",
        "src/app/api/integrations/github/start/route.ts",
        /* The Instagram OAuth ceremony — the third provider pair, added by this phase. */
        "src/app/api/integrations/instagram/callback/route.ts",
        "src/app/api/integrations/instagram/start/route.ts",
        /*
         * TRH-25's machine ingress — the first route that is not a browser redirect. It is NAMED,
         * as this list demands, so the next one is a decision somebody has to record here too.
         */
        "src/app/api/machine-delivery/scan/route.ts",
        /* MEDIA-VPS production connection: the storage acceptance ingress, NAMED like every other machine
         * door. Its own bearer secret; it reaches the storage port only (tests/media-storage-acceptance). */
        "src/app/api/media-storage/acceptance/route.ts",
        "src/app/api/observation/scan/route.ts",
        /* The RUNG 2 act path's standing issuance ingress — a third machine door, named not matched. */
        "src/app/api/standing-issuance/scan/route.ts",
        /* P6-4 (D7, D9) — the 08:00 standing research tick: its own bearer secret, inert while research-schedule is off. */
        /* P5-5 — the Monday agent-task tick. */ "src/app/api/standing-agent-task/scan/route.ts",
        "src/app/api/standing-research/scan/route.ts",
      ].sort(),
      "every route handler is accounted for: the OAuth pairs and the one machine ingress",
    );
    /* COMMERCIAL-ACTIVATION-1: Stripe delivers webhooks by POST, so that ONE route is the exception, pinned by name. */
    const STRIPE_WEBHOOK = "src/app/api/billing/stripe/webhook/route.ts";
    /* AGENT-TASK-GRANT-1: a person's withdrawal changes state, so it is POST, and refuses another site before the session. */
    const GRANT_WITHDRAWAL = "src/app/api/agent-task-grant/withdraw/route.ts";
    {
      const code = read(GRANT_WITHDRAWAL).replace(/\/\*[\s\S]*?\*\//g, "");
      assert.ok(/export async function POST/.test(code) && !/export async function (GET|PUT|PATCH|DELETE)/.test(code), "the withdrawal exposes POST only");
      const [site, session] = [code.indexOf('"sec-fetch-site") !== "same-origin"'), code.indexOf("await resolveTenantContext()")];
      assert.ok(site > 0 && session > site, "…and refuses another site's request before it reads the session");
    }
    for (const route of routes.filter((r) => r !== STRIPE_WEBHOOK && r !== GRANT_WITHDRAWAL)) {
      const code = codeOnly(read(route));
      assert.ok(/export async function GET/.test(code), `${route} must expose only GET`);
      assert.ok(!/export async function (POST|PUT|PATCH|DELETE)/.test(code), `${route} must not mutate over POST`);
    }
    {
      const code = codeOnly(read(STRIPE_WEBHOOK));
      assert.ok(/export async function POST/.test(code) && !/export async function (GET|PUT|PATCH|DELETE)/.test(code), "the Stripe webhook exposes POST only");
      assert.ok(/processStripeWebhook\(rawBody, request\.headers\.get\(""\)\)/.test(code) /* string literals are blanked by codeOnly */, "…and hands every request to the signature-verifying sync");
    }
  }

  console.log("int3-google-connection/boundaries-and-firewall: all assertions passed");
}

main();
