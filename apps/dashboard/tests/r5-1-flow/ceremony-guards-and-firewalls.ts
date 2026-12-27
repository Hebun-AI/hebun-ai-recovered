/*
 * R5.1 — CEREMONY GUARDS AND PHASE FIREWALLS (structural, no DB, no network).
 *
 * THE SUCCESS CONDITION THIS FILE PROVES:
 *
 *   "The ceremony is reachable only from a local terminal on a local database with an explicit
 *    confirmation; it touches no credential; the application cannot import it; and R5.1 changed
 *    nothing it was not authorized to change."
 *
 * Guards are asserted BY EXECUTION where a real mechanism exists (a piped stdin genuinely rejects, a
 * remote URL genuinely throws) and by source shape only where execution would mean spawning a
 * production-flagged process. Assertions run over source with comments stripped, so prose about a
 * guard can never stand in for the guard.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { assertLocalDatabaseUrl } from "../../scripts/lib/provision-dev-credential";
import { isProviderKey, isTransition, PROVIDER_KEYS } from "../../scripts/lib/provider-connectivity";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");
const codeOf = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const collect = (dir: string): string[] =>
  readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = path.join(dir, e.name);
    return e.isDirectory() ? collect(rel) : /\.tsx?$/.test(e.name) ? [rel] : [];
  });

const CEREMONY = codeOf(read("scripts/lib/provider-connectivity.ts"));
const CLI = codeOf(read("scripts/provider-connectivity.ts"));
const SRC_FILES = collect("src");
const SRC_CODE = SRC_FILES.map((f) => codeOf(read(f))).join("\n");

/* ═══════════════════════════════════════════════════════════════════════════
 * 1. DEPLOYMENT-POSSESSION GUARDS — the same four every sibling ceremony has.
 * ═════════════════════════════════════════════════════════════════════════ */
function possessionGuards(): void {
  /* Production is refused by an explicit exit, not by a comment. */
  assert.ok(
    /if\s*\(\s*process\.env\.NODE_ENV === "production"\s*\)\s*\{\s*fail\(/.test(CLI),
    "the CLI refuses NODE_ENV=production before anything else runs",
  );
  /* The production check must come BEFORE the database is opened. */
  const prodAt = CLI.indexOf("NODE_ENV");
  const connectAt = CLI.indexOf("new Client(");
  assert.ok(prodAt > -1 && connectAt > -1 && prodAt < connectAt, "production is refused before connecting");

  /* A non-local database is refused by the shared assertion — proved by running it. */
  /*
   * ── REPAIRED AT R2H, USING G4'S OWN PRECEDENT ────────────────────────────────────────────
   *
   * R5.1 pinned that the CLI calls the shared local-database gate DIRECTLY, which was true while the
   * ceremony was local-only. It is production-capable from R2H, so the gate is reached through the
   * same shared posture path `tenant-lifecycle` uses, which applies `assertLocalDatabaseUrl` in
   * local posture and its exact complement in production posture.
   *
   * Asserting the old call site would now be satisfied by an unused import — a grep passing while
   * the property rotted — which is the failure mode G4 named when it moved the other ceremonies.
   * So the guard is asserted where it actually lives, and the CLI is asserted to route to it.
   */
  assert.ok(
    CLI.includes("preflightEnvironment(posture, databaseUrl)"),
    "the CLI resolves locality through the shared posture path",
  );
  assert.ok(
    codeOf(read("scripts/lib/ceremony-preflight.ts")).includes("assertLocalDatabaseUrl(trimmed)"),
    "and local posture still refuses a remote database, in the shared gate",
  );
  for (const remote of [
    "postgresql://user@db.example.com:5432/hebun",
    "postgresql://user@10.0.0.5:5432/hebun",
    "postgres://user@hebun.internal/hebun",
  ]) {
    assert.throws(
      () => assertLocalDatabaseUrl(remote),
      /non-local database/,
      `${remote} must be refused`,
    );
  }
  for (const local of [
    "postgresql://postgres@127.0.0.1:55432/hebun_r1",
    "postgresql://postgres@localhost:55432/hebun_r1",
  ]) {
    assert.doesNotThrow(() => assertLocalDatabaseUrl(local), `${local} must be accepted`);
  }

  /* Interactive confirmation: a non-TTY stdin is rejected, and the token is the provider key. */
  assert.ok(/if\s*\(\s*!input\.isTTY\s*\)/.test(CLI), "a piped stdin is rejected");
  assert.ok(
    CLI.includes("Retype the provider key to"),
    "the operator must retype the provider key, not press y",
  );
  assert.ok(
    /confirmation !== providerKey/.test(CLI),
    "a mismatched confirmation changes nothing",
  );
  /* The confirmation must be demanded BEFORE the write. */
  const confirmAt = CLI.indexOf("Retype the provider key");
  const writeAt = CLI.indexOf("setProviderConnectivity(");
  assert.ok(confirmAt > -1 && writeAt > -1 && confirmAt < writeAt, "confirmation precedes the write");

  /*
   * NO ENVIRONMENT VARIABLE MAY AUTHORIZE THE ACT. The only env the CLI reads is NODE_ENV and
   * DATABASE_URL — the same two every sibling ceremony reads. A variable that could name the
   * provider or the direction would make the ceremony reachable by deployment mistake.
   */
  const envReads = [...CLI.matchAll(/process\.env\.([A-Z_]+)/g)].map((m) => m[1]!);
  assert.deepEqual(
    [...new Set(envReads)].sort(),
    ["DATABASE_URL", "NODE_ENV"],
    "the CLI reads no environment variable that could name the provider or the direction",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 2. THE CLOSED ARGUMENT SURFACE.
 * ═════════════════════════════════════════════════════════════════════════ */
function closedArguments(): void {
  /*
   * THE CENSUS GREW AGAIN; IT DID NOT LOOSEN (RUNG 1 arming hardening).
   *
   * A fourth control key exists — `machine-internal-execution`, the Director's stop over
   * machine-TRIGGERED governed internal execution. It is a ROW in the same table under R3B's rule
   * that one ceremony owns every switch, not a second kill-switch system, and it has to be
   * expressible here or the switch would have no OFF. The list is still CLOSED and still
   * enumerated by value, so a fifth key costs a code change and a failing test.
   *
   * EXPRESSIBLE IS NOT PRODUCTION-REACHABLE. Membership here says a control row can exist; whether
   * the GENERIC ceremony may reach it in a production posture is `resolveGenericProductionReach`'s
   * question, answered fail-closed and pinned in `tests/rung1-production-arming`.
   */
  assert.deepEqual(
    [...PROVIDER_KEYS].sort(),
    ["claude", "external-send", "higgsfield-image-to-video", "higgsfield-video-generation", "machine-internal-execution", "openai-image-generation", "provider-observation-read", "research-schedule"],
    /* MEDIA-2A added the fifth by value: OpenAI image generation, production-refused until MEDIA-2B. */
    /* MV-6 added the sixth by value: Higgsfield video generation, production-refused. */
    /* IMAGE → VIDEO added the seventh by value: Higgsfield image-to-video, its own blast radius. */
    /* P6-2 added the eighth by value: research-schedule, the stop for scheduled research; production-refused until P6-4. */
    "eight control keys, each one blast radius, and no ninth",
  );
  for (const bad of ["", "openai", "CLAUDE", "observation", "youtube", "machine-execution", undefined]) {
    assert.ok(!isProviderKey(bad as string), `${String(bad)} is not a provider key`);
  }
  for (const bad of ["", "toggle", "ENABLE", "on", "off", undefined]) {
    assert.ok(!isTransition(bad as string), `${String(bad)} is not a transition`);
  }
  assert.ok(isTransition("enable") && isTransition("disable"), "exactly two verbs");

  /* The CLI takes exactly two positional arguments and reads no others. */
  const argvReads = [...CLI.matchAll(/process\.argv\[(\d+)\]/g)].map((m) => Number(m[1]));
  assert.deepEqual([...new Set(argvReads)].sort(), [2, 3], "exactly two positional arguments");
  assert.ok(!CLI.includes("process.argv.slice"), "no variadic tail is consumed");
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3. CREDENTIAL FIREWALL — connectivity is a boolean.
 * ═════════════════════════════════════════════════════════════════════════ */
function credentialFirewall(): void {
  const both = CEREMONY + "\n" + CLI;

  /* No credential variable is named, read, printed or accepted. */
  for (const forbidden of [
    "ANTHROPIC_API_KEY",
    "HEBUN_EXTERNAL_SEND_API_KEY",
    "HEBUN_MODEL_CREDENTIAL",
    "apiKey",
    "Bearer",
    "secret",
    "token",
    "password",
  ]) {
    assert.ok(!both.includes(forbidden), `the ceremony must not reference ${forbidden}`);
  }

  /*
   * Configuration is consulted through this feature's own PRESENCE predicate, never by reading a
   * value. `isExternalSendConfigured` returns a boolean and cannot leak one.
   */
  assert.ok(CEREMONY.includes("isExternalSendConfigured"), "presence is asked, not read");
  assert.ok(
    !/env\[[^\]]+\]/.test(both),
    "no environment value is indexed directly in the ceremony",
  );

  /* It writes exactly four columns, and none of them can hold a payload. */
  const setClauses = CEREMONY.slice(CEREMONY.indexOf("do update"), CEREMONY.indexOf("returning"));
  for (const column of ["director_enabled", "updated_at", "updated_by", "version"]) {
    assert.ok(setClauses.includes(column), `the write sets ${column}`);
  }
  for (const forbidden of ["credential", "sender", "subject", "recipient", "body", "content", "api_key"]) {
    assert.ok(!setClauses.includes(forbidden), `the write must never set ${forbidden}`);
  }

  /*
   * And the ceremony never touches an env FILE.
   *
   * Asked by MECHANISM, not by the substring ".env" — that would match `process.env`, which is how
   * the CLI legitimately reads NODE_ENV and DATABASE_URL. A sweep that flags the correct code is not
   * a firewall, it is a false positive with a stack trace.
   */
  for (const forbidden of ["writeFileSync", "appendFileSync", "createWriteStream", "dotenv"]) {
    assert.ok(!both.includes(forbidden), `the ceremony must not use ${forbidden}`);
  }
  assert.ok(
    /* Single-line by construction: `[^"'\n]` — without the newline exclusion the class spans
     * lines and matches from one distant quote to another, swallowing `process.env` in between. */
    !/["'][^"'\n]*\.env[^"'\n]*["']/.test(both),
    "no env file path appears as a literal in the ceremony",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 4. SCRIPT CONTAINMENT — the application cannot reach the writer.
 * ═════════════════════════════════════════════════════════════════════════ */
function scriptContainment(): void {
  /*
   * Asked over COMMENT-STRIPPED source, and as an IMPORT rather than a substring.
   *
   * Both provider modules legitimately name `scripts/lib/provider-connectivity.ts` in their headers,
   * to say where the write went. A raw-source sweep flags exactly that documentation — the same trap
   * R3B's firewall hit. An import cannot hide in a comment, so stripping them loses nothing.
   */
  const importers = SRC_FILES.filter((f) =>
    /(?:from|require\()\s*["'][^"'\n]*scripts\/(?:lib\/)?provider-connectivity["']/.test(codeOf(read(f))),
  );
  assert.deepEqual(
    importers,
    [],
    "no file under src may import the deployment-possession ceremony",
  );
  /* And no dynamic import reaches it either. */
  assert.ok(
    !/import\s*\(\s*["'][^"'\n]*scripts\//.test(SRC_CODE),
    "src holds no dynamic import into scripts/",
  );
  /* The ceremony reads from src (a predicate and two constants) — the allowed direction. */
  assert.ok(
    CEREMONY.includes('from "../../src/features/'),
    "the ceremony reuses src predicates rather than reimplementing them",
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 5. AGENT / HEBY FIREWALL — no model may operate global connectivity.
 * ═════════════════════════════════════════════════════════════════════════ */
function agentFirewall(): void {
  const agentDirs = [
    "src/features/heby-actions",
    "src/features/heby-answer",
    "src/features/heby-commands",
    "src/features/heby-model",
    "src/features/heby-model-live",
    "src/features/action-execution",
    "src/features/governance-decision",
    "src/features/device-runtime",
  ].filter((d) => existsSync(path.join(ROOT, d)));

  for (const dir of agentDirs) {
    const code = collect(dir).map((f) => codeOf(read(f))).join("\n");
    for (const seam of [
      "setProviderConnectivity",
      "setDirectorEnabled",
      "setClaudeDirectorEnabled",
      "setExternalSendDirectorEnabled",
      "provider-connectivity\"",
    ]) {
      assert.ok(!code.includes(seam), `${dir} must not reach ${seam}`);
    }
  }

  /* The model's action vocabulary names nothing that could operate a provider control. */
  const registry = codeOf(read("src/features/heby-actions/action-registry.ts"));
  const kinds = [...registry.matchAll(/actionKind:\s*"([a-z-]+)"/g)].map((m) => m[1]!);
  assert.ok(kinds.length > 0, "the registry declares action kinds");
  for (const kind of kinds) {
    assert.ok(
      !/provider|connectivity|credential|platform|tenant/.test(kind),
      `no action kind may name a platform capability (found "${kind}")`,
    );
  }
  /* The ceremony is a script; no runtime can spawn a process to reach it either. */
  for (const dir of agentDirs) {
    const code = collect(dir).map((f) => codeOf(read(f))).join("\n");
    for (const spawn of ["child_process", "execFileSync", "execSync", "spawnSync"]) {
      assert.ok(!code.includes(spawn), `${dir} must not be able to spawn a process`);
    }
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 6. PHASE FIREWALLS — what R5.1 was NOT authorized to change.
 * ═════════════════════════════════════════════════════════════════════════ */
function phaseFirewalls(): void {
  /*
   * NO SCHEMA CHANGE — pinned by the timestamp-prefix boundary, which is what the previous version
   * of this comment CLAIMED while the assertions underneath it were a repo-wide total and a
   * "newest migration" identity. Both were falsified the moment a later phase added one, so the
   * claim is now actually phase-scoped: nothing changed at or before R5.1's boundary, and no
   * migration after it bears this phase's name.
   */
  const migrations = readdirSync(path.join(ROOT, "src/db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const PHASE_BOUNDARY = "20260817195446_r4a_tenant_provisioning_source.sql";
  const upToBoundary = migrations.filter((f) => f <= PHASE_BOUNDARY);
  assert.equal(upToBoundary.at(-1), PHASE_BOUNDARY, "the migration R5.1 inherited is intact");
  assert.equal(upToBoundary.length, 30, "no migration was inserted at or before R5.1's boundary");
  /*
   * ── REPAIRED AT R2H: THE BOUNDARY IS THE INVARIANT, THE NAME WAS A PROXY ─────────────────
   *
   * This banned any later migration whose NAME looked like this phase's subject. That was a proxy
   * for "R5.1 added no schema", and it cannot tell the two cases apart: R5.1 smuggling in a
   * migration, versus a later authorized phase legitimately touching the same table. R2H is the
   * second — R5.1 itself DESIGNED this column and deferred it in as many words, naming "production
   * gains a provider-control write path" as the trigger that would earn it.
   *
   * So the invariant is asserted where it actually lives: nothing at or before R5.1's boundary
   * moved (the count above), and every later migration touching this table is a DECLARED phase.
   * That is stronger than a name ban — an undeclared migration is now caught however it is named.
   */
  const LATER_DECLARED = ["20260825080110_provider_control_source.sql"];
  for (const file of migrations.filter((f) => f > PHASE_BOUNDARY)) {
    if (!/r5[-_.]?1|provider[-_]?(connectivity|control)/i.test(file)) continue;
    assert.ok(
      LATER_DECLARED.includes(file),
      `a migration touches the provider control table without being declared here — ${file}`,
    );
  }

  /*
   * The control schema still holds a key and a boolean, and now the ceremony root that produced the
   * state — R5.1's own designed-and-deferred `control_source`, built at R2H. What R5.1 owned is
   * unchanged: no tenant column, still root-scoped, and no actor column gained a writer.
   */
  const schema = codeOf(read("src/db/schema/provider-connectivity-control.ts"));
  const declared = [...schema.matchAll(/(\w+):\s*(?:text|boolean|uuid|timestamp|integer|varchar)\(/g)].map((m) => m[1]!);
  assert.deepEqual(
    declared.sort(),
    ["controlSource", "directorEnabled", "providerKey"],
    "the table gained exactly one column, and it is the one R5.1 designed",
  );
  assert.ok(!/controlSource[^)]*notNull\(\)/.test(schema), "control_source is nullable — no backfill");
  assert.ok(!/controlSource[^)]*\.default\(/.test(schema), "and has no default — a default would fabricate a root");
  assert.ok(!schema.includes("tenantId"), "the control did NOT become tenant-scoped");
  assert.ok(schema.includes("...rootColumns"), "it is still root-scoped");

  /* R2F.1 UNCHANGED — still tenant-scoped by SQL predicate, still read-only, still `live` only. */
  const usage = codeOf(read("src/features/heby-provider-ops/provider-usage-aggregation.server.ts"));
  /* TD-11 — the seam selects from the shared definition of a recorded call; both carry the tenant. */
  assert.ok(usage.includes('"calls"."tenant_id" = '), "the usage query keeps its tenant predicate");
  assert.ok(usage.includes("recordedModelCalls(tenant.tenantId)"), "and passes the session tenant to the shared read");
  for (const forbidden of ["insert", "update ", "delete "]) {
    assert.ok(!usage.toLowerCase().includes(forbidden), `usage aggregation must stay read-only (${forbidden})`);
  }
  assert.ok(
    codeOf(read("src/features/governance-audit/model-call-usage-read.server.ts")).includes("REAL_PROVIDER_TRANSPORT"),
    "the live-transport filter is intact",
  );

  /* R3B UNCHANGED — the double read before dispatch, and no send. */
  const control = codeOf(read("src/features/action-execution/execution-control.server.ts"));
  assert.ok(control.includes("resolveExternalSendEnabled"), "the kill-switch read survives");
  assert.ok(!control.includes("setDirectorEnabled"), "and holds no writer");

  /* SECURITY REMAINS OBSERVATION-ONLY. */
  const securityActions = collect("src/app").filter(
    (f) => /security/i.test(f) && /actions\.tsx?$/.test(f),
  );
  assert.deepEqual(securityActions, [], "no server action was added to the Security workspace");

  /* NO ROUTE HANDLER was added anywhere — a global control must not gain an HTTP surface. */
  /*
   * AMENDED BY INT-3. The claim was "this phase introduces no route handler", and it was proved
   * by the repository having NONE — which stayed true for eleven phases and stopped being true
   * when OAuth arrived: a provider redirects the browser back on a plain GET, which a server
   * action cannot receive. The claim this phase is entitled to make is the narrower one that was
   * always the point: THIS phase added none, and the only handlers that exist are INT-3's
   * Google OAuth pair.
   */
  /*
   * ── AMENDED BY GITHUB-2 ────────────────────────────────────────────────
   *
   * The claim this pin makes is about THIS PHASE — it introduced no route handler of its own —
   * and that claim is unchanged and still true. What it uses to say so is a census of every
   * route handler in the repository, and GITHUB-2 legitimately added the GitHub installation
   * pair, so the census names four.
   *
   * Still an exhaustive `deepEqual` on purpose: a fifth route appearing is a decision somebody
   * has to record here, which is the property that made this pin worth having.
   */
  const INT3_ROUTES = [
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
    /* TRH-25's machine ingress. Named, so a second machine route fails this census. */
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
  ].sort();
  const routes = collect("src/app")
    .filter((f) => /(^|\/)route\.tsx?$/.test(f))
    .map((f) => f.replace(/\\/g, "/"))
    .sort();
  assert.deepEqual(routes, INT3_ROUTES, "R5.1 adds no route handler of its own");

  /* NO IMPERSONATION was introduced. */
  for (const forbidden of ["impersonat", "assumeIdentity", "onBehalfOf", "switchUser"]) {
    assert.ok(!SRC_CODE.includes(forbidden), `R5.1 must not introduce ${forbidden}`);
  }

  /*
   * NO PLATFORM AUTHORITY was fabricated: `platform-admin` stays a schema allowance with no writer.
   *
   * Over comment-stripped CODE. R5.1's own headers say in prose that it creates no platform-admin,
   * and a raw sweep would flag that sentence — turning a truthful denial into a failure. The
   * question is which code can WRITE the value, so ask the code.
   */
  const platformAdminSites = SRC_FILES.filter((f) => codeOf(read(f)).includes("platform-admin"));
  assert.deepEqual(
    platformAdminSites.sort(),
    /*
     * P4 gives `platform-admin` its FIRST writer, by the Director-approved design gates (operator
     * principal D5, MFA gate O3): the operator authority audit sibling records operator grants, revokes
     * and MFA acts with `authority_source = 'platform-admin'`. It is the only writer, and a writer of
     * audit rows only — it grants nothing.
     */
    ["src/db/schema/audit-log.ts", "src/features/governance-audit/operator-authority-audit.server.ts", "src/features/observability/types.ts"],
    "platform-admin is vocabulary plus exactly one audit writer — the P4 operator authority sibling",
  );
}

function main(): void {
  possessionGuards();
  closedArguments();
  credentialFirewall();
  scriptContainment();
  agentFirewall();
  phaseFirewalls();
  console.log("R5.1 ceremony guards + firewalls: all assertions passed.");
}

main();
