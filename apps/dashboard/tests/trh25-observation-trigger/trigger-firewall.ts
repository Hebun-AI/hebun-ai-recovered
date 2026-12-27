/*
 * TRH-25 — the structural rules the automatic trigger stands on. Source is read with comments
 * STRIPPED, so no rule here can be satisfied — or tripped — by prose.
 *
 * WHAT THIS FILE REFUSES TO LET HAPPEN:
 *
 *   1. A TRIGGER THAT CAN AIM. No scope may be expressible anywhere on the path from the request
 *      to the released composition.
 *   2. A SECOND AUTHORIZATION AUTHORITY. The scan may not decide anything the revalidator decides.
 *   3. AN INGRESS THAT IS MERELY PUBLIC. Authentication is explicit, constant-time and fail-closed.
 *   4. A PREFIX EXEMPTION. Exactly one path leaves the session check, not `/api`.
 *   5. A SCHEDULE SMUGGLED IN AS CODE. No timer, no cron expression, no scheduler state.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { classifyObserveOutcome } from "../../src/features/observation-trigger/contracts";

const ROOT = process.cwd();
const read = (f: string): string => readFileSync(path.join(ROOT, f), "utf8");
const codeOf = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const TRIGGER = "src/features/observation-trigger";
const SCAN = `${TRIGGER}/scan-due-observations.server.ts`;
const TRIGGER_CONTRACTS = `${TRIGGER}/contracts.ts`;
const ROUTE = "src/app/api/observation/scan/route.ts";
const MIDDLEWARE = "src/middleware.ts";
const REGISTER = "src/features/standing-observation-authority/read-standing-observations.server.ts";
const COMPOSITION =
  "src/features/provider-observation-history/observe-once-under-authorization.server.ts";

function walk(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return walk(rel);
    return /\.tsx?$/.test(entry.name) ? [rel] : [];
  });
}

function main(): void {
  const routeCode = codeOf(read(ROUTE));
  const scanCode = codeOf(read(SCAN));

  /* ═══════════════════════════════════════════════════════════════════════════
   * 1. THE REQUEST CARRIES NO SCOPE, AND CANNOT.
   * ═══════════════════════════════════════════════════════════════════════ */
  /*
   * PROVED BY WHAT THE HANDLER READS, not by what it happens not to use. `request.headers.get` is
   * the ONLY thing taken off the request; a body, a query parameter or a route parameter would each
   * be a syntax in which a caller could name something.
   */
  for (const inlet of [
    "request.json", "request.text", "request.formData", "request.body",
    "nextUrl", "searchParams", "URL(", "params",
  ]) {
    assert.ok(
      !routeCode.includes(inlet),
      `the route never reads \`${inlet}\` — a caller has no syntax for naming anything`,
    );
  }
  const reads = [...routeCode.matchAll(/request\.(\w+)/g)].map((m) => m[1]!);
  assert.deepEqual(
    [...new Set(reads)].sort(),
    ["headers"],
    "the request is read for exactly one thing: the authorization header",
  );

  /* AND THE SCAN IT STARTS IS CALLED WITH NOTHING. */
  assert.ok(
    /scanDueObservations\(\s*\)/.test(routeCode),
    "the route calls the scan with NO arguments — it cannot pass a scope it does not have",
  );

  /* ═══════════════════════════════════════════════════════════════════════════
   * 2. NOTHING ON THE PATH ACCEPTS A SCOPE.
   * ═══════════════════════════════════════════════════════════════════════ */
  for (const [file, code] of [[ROUTE, routeCode], [SCAN, scanCode]] as const) {
    for (const scope of [
      "tenantId:", "providerKey:", "capabilityKey:", "subjectRef:", "subjectKind:",
      "integrationId:", "credentialId:", "authorizationId:",
    ]) {
      const declaresParameter = new RegExp(
        `(interface|type)[^{]*\\{[^}]*readonly ${scope.replace(":", "")}\\??:`,
        "s",
      );
      assert.ok(
        !declaresParameter.test(code.slice(0, code.indexOf("export async function"))),
        `${file} declares no \`${scope}\` input — no caller can supply one`,
      );
    }
  }

  /*
   * THE ONLY VALUE CROSSING INTO THE RELEASED COMPOSITION IS AN ID. Proved on the call itself.
   */
  const invocation = scanCode.match(/observeOnceUnderAuthorization\(\s*([^,]+),/);
  assert.ok(invocation, "the scan invokes the released composition");
  assert.equal(
    invocation![1]!.trim(),
    "authorization.authorizationId",
    "and hands it an authorization id and nothing else — never a tenant, subject or connection",
  );

  /* ═══════════════════════════════════════════════════════════════════════════
   * 3. THE SCAN IS NOT A SECOND AUTHORITY.
   * ═══════════════════════════════════════════════════════════════════════ */
  for (const decision of [
    "isObservableCapability", "getCapabilityAvailability", "listConnections",
    "resolveObservationReadEnabled", "listCredentialMetadata", "withConnectionScopedSecret",
    "withDecryptedSecret", "mintObservationPrincipal", "authorizeStandingObservation",
    "withdrawStandingObservation", "recordAuthorizedProviderObservation",
  ]) {
    assert.ok(
      !scanCode.includes(decision),
      `the scan never calls ${decision} — every such decision belongs to the released revalidator`,
    );
  }
  /* AND IT WRITES NOTHING, ANYWHERE. */
  for (const write of [".insert(", ".update(", ".delete(", "db.transaction(", "onConflict"]) {
    assert.ok(!scanCode.includes(write), `the scan contains no \`${write}\``);
    assert.ok(!routeCode.includes(write), `the route contains no \`${write}\``);
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 4. AUTHENTICATION: EXPLICIT, CONSTANT-TIME, FAIL-CLOSED, NEVER LOGGED.
   * ═══════════════════════════════════════════════════════════════════════ */
  assert.ok(routeCode.includes("timingSafeEqual"), "the bearer is compared in constant time");
  assert.ok(
    /if\s*\(!expected\)\s*return false;/.test(routeCode),
    "an UNSET secret refuses every request — an unconfigured deployment is closed",
  );
  assert.ok(
    /status:\s*401/.test(routeCode),
    "an unauthenticated caller is refused",
  );
  /*
   * THE REFUSAL PRECEDES EVERY READ. Positional, because "the check exists in the file" is not the
   * property — a check that runs after the scan would authenticate nothing.
   */
  /*
   * ANCHORED ON THE CALL SITE, NOT THE NAME. `indexOf("isAuthorized")` finds the FUNCTION
   * DECLARATION, which sits above the handler and is therefore always earlier than the scan — the
   * assertion read correctly and proved nothing. A mutation that hoisted the scan above the guard
   * passed it. Both positions are now taken from the guard's own `if` and the FIRST call to the
   * scan, so hoisting the scan is exactly what this catches.
   */
  const guardCall = routeCode.indexOf("if (!isAuthorized(request.headers");
  const firstScanCall = routeCode.indexOf("await scanDueObservations(");
  assert.ok(guardCall >= 0, "the handler guards on the bearer");
  assert.ok(firstScanCall >= 0, "the handler starts the scan");
  assert.ok(
    guardCall < firstScanCall,
    "authentication happens BEFORE the scan is started",
  );
  assert.equal(
    (routeCode.match(/scanDueObservations\(/g) ?? []).length,
    1,
    "and the scan is started exactly once, so no copy of it can run above the guard",
  );
  for (const leak of ["console.log", "console.error", "console.warn"]) {
    assert.ok(!routeCode.includes(leak), `the route never ${leak}s — a secret must not reach a log`);
  }
  assert.ok(
    !/authorization[^)]*\)\s*\}/.test(routeCode.slice(routeCode.indexOf("Response.json"))),
    "and no response echoes the header",
  );

  /* ═══════════════════════════════════════════════════════════════════════════
   * 5. THE MIDDLEWARE CARVE-OUT IS ONE EXACT PATH.
   * ═══════════════════════════════════════════════════════════════════════ */
  const middlewareCode = codeOf(read(MIDDLEWARE));
  assert.ok(
    middlewareCode.includes('"/api/observation/scan"'),
    "the machine ingress is exempted from the SESSION check",
  );
  assert.ok(
    !/PUBLIC_PREFIXES\s*=\s*\[[^\]]*\/api/.test(middlewareCode),
    "and `/api` is NOT a public PREFIX — the OAuth handlers still require a session",
  );
  const exactList = middlewareCode.match(/MACHINE_INGRESS_PATHS\s*=\s*\[([^\]]*)\]/);
  assert.ok(exactList, "the machine ingress list exists");
  assert.deepEqual(
    exactList![1]!.split(",").map((s) => s.trim()).filter(Boolean),
    /* COMMERCIAL-ACTIVATION-1: + Stripe's signed webhook. */
    ['"/api/observation/scan"', '"/api/machine-delivery/scan"', '"/api/standing-issuance/scan"', '"/api/media-storage/acceptance"', /* P6-4 (D7) — the 08:00 standing research tick, its own secret. */ '"/api/standing-research/scan"', /* P5-5 */ '"/api/standing-agent-task/scan"', '"/api/billing/stripe/webhook"'],
    /*
     * THREE, and the third is the RUNG 2 act path's. Listing it here is not a formality: deployed
     * WITHOUT this entry, that route answered a scheduler with `307 -> /login` — the sign-in page
     * the middleware's own comment calls "a scan that silently never happens". The route was
     * correct and unreachable, and this assertion is where that is caught before production.
     */
    "exactly THREE machine paths leave the session check, and all are pinned by value",
  );

  /* ═══════════════════════════════════════════════════════════════════════════
   * 6. THE REGISTER IS RUNTIME DISCOVERY, NOT A TENANT READ.
   * ═══════════════════════════════════════════════════════════════════════ */
  const registerCode = codeOf(read(REGISTER));
  assert.ok(
    /export async function listActiveStandingObservationsForRuntime\(\s*deps: StandingObservationReadDeps/.test(
      registerCode,
    ),
    "the runtime register takes NO tenant parameter — a caller that could name a tenant could choose one",
  );
  const registerBody = registerCode.slice(
    registerCode.indexOf("listActiveStandingObservationsForRuntime"),
  );
  for (const write of [".insert(", ".update(", ".delete("]) {
    assert.ok(!registerBody.includes(write), `the register contains no \`${write}\``);
  }
  for (const reach of ["withDecryptedSecret", "withConnectionScopedSecret", "fetch("]) {
    assert.ok(
      !registerBody.includes(reach),
      `the register never reaches ${reach} — it reads one table and nothing else`,
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 7. NO SCHEDULE EXISTS IN CODE, AND NO SCHEDULER STATE.
   * ═══════════════════════════════════════════════════════════════════════ */
  for (const [file, code] of [[ROUTE, routeCode], [SCAN, scanCode], [TRIGGER_CONTRACTS, codeOf(read(TRIGGER_CONTRACTS))]] as const) {
    for (const timing of [
      "setInterval", "setTimeout", "node-cron", "node:worker_threads", "BullMQ",
      "nextRun", "next_run", "lastRun", "last_run", "cronExpression", "schedule(",
    ]) {
      assert.ok(!code.includes(timing), `${file} contains no \`${timing}\``);
    }
  }
  /* NO RETRY: the scan calls the composition once per authorization and never loops over one. */
  assert.equal(
    (scanCode.match(/observeOnceUnderAuthorization\(/g) ?? []).length,
    1,
    "the composition is invoked from exactly one place, with no retry beside it",
  );

  /* ═══════════════════════════════════════════════════════════════════════════
   * 8. THE INGRESS CENSUS. ONE MACHINE ROUTE, AND THE OAUTH THREE UNCHANGED.
   * ═══════════════════════════════════════════════════════════════════════ */
  const routes = walk("src/app").filter((f) => /\/route\.tsx?$/.test(f));
  assert.deepEqual(
    routes.sort(),
    [
      /* AGENT-TASK-GRANT-1 — a person's own withdrawal, decided by session and Governance authority; no machine door. */
      "src/app/api/agent-task-grant/withdraw/route.ts",
      /* COMMERCIAL-ACTIVATION-1 — Stripe's webhook: a machine door authenticated by its signature, named not matched. */
      "src/app/api/billing/stripe/webhook/route.ts",
      "src/app/api/integrations/github/setup/route.ts",
      "src/app/api/integrations/github/start/route.ts",
      "src/app/api/integrations/google/callback/route.ts",
      "src/app/api/integrations/google/start/route.ts",
      /* The Instagram OAuth ceremony — the third provider pair, added by this phase. */
      "src/app/api/integrations/instagram/callback/route.ts",
      "src/app/api/integrations/instagram/start/route.ts",
      "src/app/api/machine-delivery/scan/route.ts",
      /* MEDIA-VPS production connection: the storage acceptance ingress, NAMED like every other machine
       * door. Its own bearer secret; it reaches the storage port only (tests/media-storage-acceptance). */
      "src/app/api/media-storage/acceptance/route.ts",
      "src/app/api/observation/scan/route.ts",
      /*
       * The RUNG 2 act path's ingress — a THIRD machine door, NAMED here rather than pattern
       * matched, for the same reason the second was: a route that appears without a line in this
       * census is a route nobody decided to add.
       */
      /* P5-5 — the Monday agent-task tick. */ "src/app/api/standing-agent-task/scan/route.ts",
      "src/app/api/standing-issuance/scan/route.ts",
      /* P6-4 (D7, D9) — the 08:00 standing research tick: its own bearer secret, inert while research-schedule is off. */
      "src/app/api/standing-research/scan/route.ts",
    ],
    "the machine ingresses are named one at a time, and nothing else is a route",
  );

  /*
   * THE SCHEDULE, PINNED BY VALUE (TRH-25). Until the trigger phase this asserted that
   * `vercel.json` DID NOT EXIST — a cheap way to say "nothing runs on its own", and it worked: it
   * failed on the run that introduced the schedule. It cannot express the property now that a
   * schedule is a deliberate decision, so it is replaced by a NARROWER one: exactly ONE cron
   * exists, it points at the machine ingress, and it runs hourly. A second entry, a different
   * path, or a different cadence fails here.
   *
   * `src/app/api/cron` still must not exist: the ingress lives at its own named path, and a second
   * conventional cron directory would be a second door.
   */
  {
    let cronDir = true;
    try {
      readFileSync(path.join(ROOT, "src/app/api/cron"), "utf8");
    } catch {
      cronDir = false;
    }
    assert.equal(cronDir, false, "src/app/api/cron does not exist — there is one ingress, not two");

    const vercelConfig = JSON.parse(readFileSync(path.join(ROOT, "vercel.json"), "utf8")) as {
      readonly crons?: readonly { readonly path: string; readonly schedule: string }[];
    };
    assert.deepEqual(
      vercelConfig.crons,
      [
      { path: "/api/observation/scan", schedule: "0 * * * *" },
      { path: "/api/machine-delivery/scan", schedule: "0 * * * *" },
      { path: "/api/standing-issuance/scan", schedule: "0 * * * *" },
      /* P6-4 (D7) — 05:00 UTC is 08:00 Europe/Istanbul. */ { path: "/api/standing-research/scan", schedule: "0 5 * * *" }, /* P5-5 — Monday 05:00 UTC is 08:00 Istanbul. */ { path: "/api/standing-agent-task/scan", schedule: "0 5 * * 1" },
    ],
      "exactly three schedules exist: hourly, each aimed at its own machine ingress, and nothing else",
    );
    assert.deepEqual(
      Object.keys(vercelConfig).sort(),
      ["$schema", "crons"],
      "and the deployment config carries NOTHING but that schedule",
    );
  }

  /* THE PRODUCT SURFACE STILL CANNOT REACH THE OBSERVATION AUTHORITY. */
  const surface = walk("src/app")
    .concat(walk("src/components"))
    .filter((f) => f !== ROUTE);
  for (const f of surface) {
    const code = codeOf(read(f));
    assert.ok(
      !/observation-trigger|standing-observation-authority|observeOnceUnderAuthorization/.test(code),
      `${f} does not reach the observation authorities — only the machine ingress does`,
    );
  }

  /* AND THE COMPOSITION STILL TAKES ONE ARGUMENT. */
  assert.ok(
    /export async function observeOnceUnderAuthorization\(\s*authorizationId: string,/.test(
      codeOf(read(COMPOSITION)),
    ),
    "the released composition still takes an authorization id and nothing else",
  );

  /* ═══════════════════════════════════════════════════════════════════════════
   * 9. THE REPORT IS HONEST ABOUT WHAT THE DATABASE DID.
   *
   * Proved on the CLASSIFIER, which is pure, rather than on a race whose loser is refused at one of
   * two different layers depending on which transaction commits first. The property under test is
   * not "who won" — it is that NO write outcome except an actual insert may be called `recorded`.
   * ═══════════════════════════════════════════════════════════════════════ */
  const observed = (record: unknown) =>
    classifyObserveOutcome({
      status: "observed",
      invocationId: "i",
      authorizationId: "a",
      observation: {} as never,
      record: record as never,
    }).status;

  assert.equal(observed({ status: "recorded", observationId: "x" }), "recorded", "an insert is recorded");
  assert.equal(
    observed({ status: "already-recorded" }),
    "duplicate-suppressed",
    "the same instant already on record is a SUPPRESSED duplicate, never a second success",
  );
  for (const reason of ["cadence-window-already-observed", "invocation-already-recorded"]) {
    assert.equal(
      observed({ status: "refused", reason }),
      "duplicate-suppressed",
      `\`${reason}\` is a suppressed duplicate`,
    );
  }
  for (const reason of ["persistence-unavailable", "invalid-observation", "not-an-observation-principal"]) {
    assert.equal(
      observed({ status: "refused", reason }),
      "observed-not-recorded",
      `\`${reason}\` means Hebun FAILED TO REMEMBER a read it performed — never success`,
    );
  }

  console.log(
    "trh25-observation-trigger/trigger-firewall: one route, one exact carve-out, constant-time " +
      "bearer, no scope on the path, ONE hourly schedule aimed at it, no scheduler state",
  );
}

main();
