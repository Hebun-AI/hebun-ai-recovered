/*
 * PRINCIPAL-FW-1 — `TenantContext` MEANS AN AUTHORIZED **HUMAN** TENANT MEMBER, MECHANICALLY.
 *
 * ── WHAT THIS PHASE DID AND DID NOT DO ──────────────────────────────────────
 *
 * It changed a TYPE, not a behaviour. No credential, session, membership, role, permission,
 * runtime, execution, provider binding or machine ingress was created, and no schema moved. The
 * only thing that is now true which was not true before is that a value of type `TenantContext`
 * cannot be produced outside the human session runtime.
 *
 * ── WHY THAT MATTERS BEFORE ANY AGENT AUTHENTICATION EXISTS ─────────────────
 *
 * The census below counts the call sites that stamp `actor_type = 'human'` with an id taken from
 * this context. They are correct only because the type cannot carry a non-human. The seven
 * human-only CHECK constraints do NOT protect them — a CHECK validates the literal the writer
 * supplied, not the principal that supplied it — so if an agent principal ever became passable to
 * one of those writers, every constraint would still report green while the attribution was false.
 *
 * The brand makes that unrepresentable now, while it is still free.
 *
 * ── WHAT THE BRAND IS NOT ───────────────────────────────────────────────────
 *
 * COMPILE-TIME ONLY. It is not a runtime principal check and this file never claims it is. The
 * runtime human firewall is unchanged: `auth_identities`, `user_session_contexts` and `memberships`
 * all carry NOT NULL foreign keys to `users`, so an agent cannot obtain a session at all.
 *
 * Source is read with comments STRIPPED wherever a rule could otherwise be satisfied — or tripped —
 * by prose. This file and its subjects discuss the very things they forbid.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (f: string): string => readFileSync(path.join(ROOT, f), "utf8");
const codeOf = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const CONTRACT = "src/features/auth/tenant/tenant-context.ts";
const PRODUCER = "src/features/auth-runtime/session-service.server.ts";
const AUTH_BARREL = "src/features/auth/index.ts";
const SERVER_BARREL = "src/features/auth/server.ts";
const MIGRATIONS = "src/db/migrations";

/** Released authorities this phase must not have moved. */
const UNTOUCHED: readonly (readonly [string, string])[] = [
  /*
   * The two durable-agent writers LEFT THIS LIST AT APF-1, which deliberately bound create and
   * retire to Governance authority. What this firewall owns about them is asserted below instead:
   * PRINCIPAL-FW-1's own commit did not move them, and both still accept only the human context.
   */
  ["src/db/schema/auth-credential.ts", "edc303c"],
  /*
   * `user-session-context.ts` LEFT THIS LIST AT P4 (operator MFA): the Director-approved MFA design
   * gate (`hebun-p4-mfa-design-gate.md`, commit 6b1e2229) adds exactly two nullable columns and one
   * CHECK to the session row. It is pinned below to edc303c outside those NAMED regions, and the
   * regions themselves are held to the human-only invariant.
   */
  ["src/db/schema/user.ts", "edc303c"],
  ["src/db/schema/membership.ts", "edc303c"],
  ["src/features/auth-runtime/credential-repository.server.ts", "edc303c"],
  ["src/features/auth-runtime/password-hash.server.ts", "edc303c"],
  ["src/features/auth-runtime/request-session.server.ts", "edc303c"],
  /*
   * `src/middleware.ts` LEFT THIS LIST AT TRH-25, and was replaced by something stronger.
   *
   * Byte-identity was a cheap way to say "nobody widened ingress", and it worked: it caught the
   * machine-ingress carve-out on the run that introduced it. But the carve-out is a decision that
   * was made deliberately, so the pin can no longer express the property — and re-pinning to a new
   * SHA would only defer the same conversation to the next legitimate change.
   *
   * The properties this firewall actually cares about are asserted directly, below, and they are
   * NARROWER than the byte pin: the human public surface must be exactly what it was, and exactly
   * ONE machine path may skip the session check.
   */
];

const HUMAN_ONLY_CHECKS = [
  "action_permits_human_authorizer_chk",
  "decision_records_bootstrap_human_chk",
  "heby_action_requests_human_approver_chk",
  "identity_enrollment_requests_human_approver_chk",
  "knowledge_external_references_human_declarer_chk",
  "knowledge_external_references_human_withdrawer_chk",
  "membership_authorizations_human_authorizer_chk",
] as const;

function walk(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return walk(rel);
    return /\.tsx?$/.test(entry.name) ? [rel] : [];
  });
}

function main(): void {
  const contract = read(CONTRACT);
  const contractCode = codeOf(contract);
  const producerCode = codeOf(read(PRODUCER));
  const srcFiles = walk("src");

  /* ── 1. THE TYPE IS NOMINAL, AND THE MARKER IS UNREACHABLE ────────────────
   *
   * `declare const` with no `export` is the whole mechanism: a symbol another module cannot name is
   * a property another module cannot supply. If the marker were ever exported, the type would go
   * back to being forgeable by anyone willing to import it.
   */
  assert.ok(
    /declare const humanTenantContextBrand: unique symbol;/.test(contractCode),
    "the nominal marker is declared as a unique symbol",
  );
  assert.ok(
    !/export\s+(declare\s+)?const humanTenantContextBrand/.test(contractCode),
    "the nominal marker is NOT exported — an exported marker is a forgeable type",
  );
  assert.ok(
    /interface TenantContext extends TenantContextFields \{[\s\S]*?readonly \[humanTenantContextBrand\]: true;/.test(
      contractCode,
    ),
    "`TenantContext` carries the marker, so an object with the right fields is still not one",
  );
  /* The marker must not leak through any other module, barrel included. */
  const leaks = srcFiles.filter(
    (f) => f !== CONTRACT && codeOf(read(f)).includes("humanTenantContextBrand"),
  );
  assert.deepEqual(leaks, [], "no module outside the contract can even name the marker");

  /* ── 2. EXACTLY ONE MINT, AND EXACTLY ONE PRODUCTION CALLER ───────────────
   *
   * Two separate facts. The FIRST is that only one function applies the marker; the second is that
   * only one place in `src/` calls it. A second caller would be a second authority minting the same
   * authorization out of different evidence, which is precisely what "one owner" forbids.
   */
  const minters = srcFiles.filter((f) => /export function asHumanTenantContext\b/.test(read(f)));
  assert.deepEqual(minters, [CONTRACT], "exactly one module defines the mint");

  const callers = srcFiles.filter(
    (f) =>
      f !== CONTRACT &&
      f !== SERVER_BARREL &&
      /\basHumanTenantContext\s*\(/.test(codeOf(read(f))),
  );
  assert.deepEqual(
    callers,
    [PRODUCER],
    "exactly one production module mints an authority projection — the human session runtime",
  );

  /*
   * AND THE CAST CANNOT BECOME A GENERIC ESCAPE HATCH. `TenantContext` extends `TenantContextFields`,
   * so the mint NARROWS a value the compiler already checked field by field. There is no `unknown`
   * step, which is what stops it laundering an arbitrary object.
   */
  assert.ok(
    /return fields as TenantContext;/.test(contractCode),
    "the mint narrows an already-checked value",
  );
  assert.ok(
    !/as unknown as TenantContext/.test(contractCode),
    "the mint never launders through `unknown` — that would switch off field checking",
  );
  /*
   * OUTSIDE THE CONTRACT, THE ONLY TOLERATED CAST IS NULL-NARROWING.
   *
   * Several released authorities take `TenantContext | null`, refuse null in a guard, and then
   * write `tenant as TenantContext` to drop the null. That forges nothing — the value was already
   * branded by the session runtime; the cast only removes a union member the guard has excluded.
   *
   * What must never appear is a cast whose OPERAND is not already a `TenantContext`: an object
   * literal (`} as TenantContext`) would manufacture authority from a shape, and an `unknown` step
   * would launder anything at all. So the rule is on the operand, not on the keyword.
   */
  const forging: string[] = [];
  for (const f of srcFiles) {
    if (f === CONTRACT) continue;
    const code = codeOf(read(f));
    for (const m of code.matchAll(/(\S+)\s+as\s+TenantContext\b/g)) {
      const operand = m[1]!;
      if (operand === "}" || operand.endsWith("}") || operand === "unknown") forging.push(`${f}: ${m[0]}`);
    }
    if (/as\s+unknown\s+as\s+TenantContext/.test(code)) forging.push(`${f}: unknown-laundering`);
  }
  assert.deepEqual(
    forging,
    [],
    "no module manufactures a `TenantContext` from a literal or launders one through `unknown`",
  );

  /* ── 3. THE PRODUCER IS THE HUMAN SESSION RUNTIME, AND STILL EARNS IT ─────
   *
   * The mint is downstream of the guards, not a replacement for them. If the role requirement were
   * removed, an authenticated human with no authority would receive an authority projection.
   */
  assert.ok(
    /const tenantContextFields: TenantContextFields = \{/.test(producerCode),
    "the producer builds the fields under their own type, so every field stays checked",
  );
  assert.ok(
    /asHumanTenantContext\(tenantContextFields\)/.test(producerCode),
    "the producer mints from exactly those fields",
  );
  for (const guard of [
    'if (!membership.roleId) {',
    'roleId: row.membershipRoleId!,',
  ]) {
    assert.ok(
      producerCode.includes(guard),
      `the producer still requires an authorizing role (\`${guard}\`)`,
    );
  }
  assert.ok(
    /export async function selectTenantForSession\(/.test(producerCode),
    "`selectTenantForSession` remains the explicit transition into tenant-bound authorization",
  );
  assert.ok(
    /current\.activeTenantId !== null \|\|\s*\n?\s*current\.activeMembershipId !== null/.test(
      producerCode,
    ),
    "the transition refuses a session that is ALREADY tenant-bound — it is a transition, not a re-mint",
  );

  /* ── 4. THE PRE-TENANT PATH MINTS NOTHING ─────────────────────────────────
   *
   * Authenticated-but-not-authorized already exists for humans, and must keep producing no
   * authority projection at all. Scoped to the function body, because a module-wide search would
   * match the authorized path further down the same file and could never fail.
   */
  const preStart = producerCode.indexOf("async function issuePreTenantSession");
  assert.ok(preStart > 0, "the pre-tenant issuer was located");
  const preEnd = producerCode.indexOf("export async function resolveSessionFromReference", preStart);
  assert.ok(preEnd > preStart, "the pre-tenant issuer's end was located");
  const preTenant = producerCode.slice(preStart, preEnd);
  assert.ok(
    !preTenant.includes("asHumanTenantContext") && !preTenant.includes("TenantContextFields"),
    "the pre-tenant path mints no authority projection — authenticated is not authorized",
  );
  for (const nulled of ["activeTenantId: null", "activeMembershipId: null", "membershipVersion: null"]) {
    assert.ok(
      preTenant.includes(nulled),
      `the pre-tenant receipt carries no authorization (\`${nulled}\`)`,
    );
  }

  /* ── 5. NO `actorType` UNION, NO GENERIC PRINCIPAL ────────────────────────
   *
   * The whole point is that a future agent principal is a DIFFERENT type. Widening this one would
   * have turned every human-stamping writer into a latent false attribution instead.
   */
  assert.ok(
    !/actorType/.test(contractCode),
    "`TenantContext` gained no actorType — it is human by identity, not by a field a caller sets",
  );
  const principalAbstractions = srcFiles.filter((f) =>
    /\b(interface|type)\s+AuthenticatedPrincipal\b/.test(codeOf(read(f))),
  );
  assert.deepEqual(
    principalAbstractions,
    [],
    "no generic principal abstraction was introduced — that waits for a real machine ingress",
  );

  /* ── 6. THE AGENT SIDE GAINED NOTHING ─────────────────────────────────────── */
  const authSurface = [
    "src/features/auth",
    "src/features/auth-runtime",
  ].flatMap((d) => walk(d));
  for (const f of authSurface) {
    const code = codeOf(read(f));
    assert.ok(
      !/actorType\s*[:=]\s*"agent"/.test(code) && !/"agent"\s*===\s*actorType/.test(code),
      `${f} introduces no agent principal path into human authentication`,
    );
  }
  /*
   * `agents.tenant_id` REMAINS OWNERSHIP, NOT PERMISSION. Every reader uses it as a scoping
   * predicate beside a human's own tenant id; none treats it as a grant.
   *
   * EXTENDED BY SIA-2.6 AND AGAIN BY SIA-3, AND EXTENDED RATHER THAN RELAXED BOTH TIMES.
   *
   * The two TABLE DEFINITIONS below name `agents.tenantId` as half of a composite foreign key, so
   * that neither an origination invocation nor an improvement hypothesis can be attached to
   * another tenant's agent. That is not a reader treating tenancy as a grant — it is the same
   * ownership claim made structural, enforced by the database instead of by a predicate somebody
   * has to remember.
   *
   * SIA-3 adds a READER as well, and it is the permitted kind: its read model joins
   * `agents.tenantId` to the hypothesis row's own tenant so an agent NAME can only ever come from
   * an agent this tenant owns. A scoping predicate beside the human's tenant id — never a grant.
   *
   * AMA-1 adds two more, both permitted kinds. `db/schema/agent-mandate.ts` names
   * `agents.tenantId` as the second half of a composite foreign key — the same tenant-safety
   * mechanism SIA-2.6 and SIA-3 use, which makes bounding another tenant's agent a DATABASE error
   * rather than a predicate somebody can forget. `establish-agent-mandate.server.ts` uses it as a
   * scoping predicate when it resolves the subject agent. Neither is a grant, and neither reads a
   * configuration column: the AMA-1 firewall enumerates the `agents` columns that feature may
   * touch at all.
   *
   * RUNG 2 adds two more, both permitted kinds and neither a grant.
   * `db/schema/standing-mutation-authorization.ts` names `agents.tenantId` as the second half of a
   * composite foreign key, so an envelope naming ANOTHER tenant's agent is a DATABASE error rather
   * than a predicate somebody can forget — the same mechanism AMA-1, SIA-2.6 and SIA-3 use.
   * `read-standing-mutations.server.ts` uses it as a scoping predicate when it joins the agent's
   * own name onto an envelope it has already scoped to the session tenant. Neither reads a
   * configuration column, and neither confers anything on anybody.
   *
   * MEDIA-1 adds one, a permitted kind and not a grant. `db/schema/media-asset.ts` names
   * `agents.tenantId` as the second half of a composite foreign key, so a generation invocation
   * recording ANOTHER tenant's agent as its author is a DATABASE error. The Media Asset runtime reads
   * no agent row itself: it resolves the author through the released authorship seam.
   *
   * The census stays EXACT, which is the whole value of it: a twelfth file still fails here.
   */
  const agentTenantReaders = srcFiles.filter((f) => /agents\.tenantId/.test(codeOf(read(f))));
  assert.deepEqual(
    agentTenantReaders.sort(),
    [
      /*
       * AP-1 removed the creation authority from this census: its only `agents.tenantId` read was
       * the one-shot existence count, which AP-1 deleted. It still WRITES the tenant from context.
       */
      "src/features/agent-identity/read-durable-agent-identity.server.ts",
      /* AGENT-REVOCATION-1 — a tenant SCOPE predicate: the agent's version and mandate revision, compared before a dispatch. It confers nothing. */
      "src/features/agent-identity/agent-prior-authority.server.ts",
      "src/features/agent-identity/retire-durable-agent-identity.server.ts",
      /* L-2b — tenant SCOPE predicate on the suspension writer's locked lookup and guarded UPDATE. */
      "src/features/agent-identity/suspend-durable-agent-identity.server.ts",
      "src/db/schema/heby-origination-invocation.ts",
      "src/db/schema/agent-improvement-hypothesis.ts",
      "src/features/agent-improvement-hypothesis/read-improvement-hypotheses.server.ts",
      "src/db/schema/agent-mandate.ts",
      "src/features/agent-mandate/establish-agent-mandate.server.ts",
      /* AP-2 — tenant SCOPE predicates for the column-scoped placement read and write. */
      "src/features/organization-authority/read-agent-placement.server.ts",
      "src/features/organization-authority/write-agent-placement.server.ts",
      "src/db/schema/standing-mutation-authorization.ts",
      "src/features/standing-mutation-authority/read-standing-mutations.server.ts",
      "src/db/schema/media-asset.ts",
      /*
       * P4 dashboard — the Platform Admin agent COUNT per organization (operator principal D4: "counts
       * only"). `agents.tenantId` is the GROUP BY key and the page's id filter; the reader is reached only
       * behind an active operator grant AND session MFA, audited per view. It reads no configuration
       * column and confers nothing.
       */
      "src/features/admin-views/platform-readers.server.ts",
      /* P6-2 — the standing research authorization binds its agent by the (tenant_id, id) composite key. A table definition, not a reader. */
      "src/db/schema/coordination-plan.ts", /* HEBY-COORDINATOR-1 — composite FK to agents (tenant_id, id). A table definition, not a reader. */
      "src/db/schema/agent-task-data-grant.ts", /* AGENT-TASK-GRANT-1 — composite FK to agents (tenant_id, id). A table definition, not a reader. */
      "src/db/schema/standing-agent-task.ts", /* P5-5 — composite FK to agents (tenant_id, id). */
      "src/db/schema/standing-research-authorization.ts",
      /* P5-4 — the plan's agent limit counts this tenant's agents not retired. A scoping predicate in a count, not a grant. */
      "src/features/tenant-entitlements/agent-limit.server.ts",
      "src/db/schema/unchecked-agent-draft.ts", /* T2A-RESUME-1 — composite FK to agents (tenant_id, id). A table definition, not a reader. */
    ].sort(),
    "`agents.tenant_id` is a tenant SCOPE in nine readers (AP-2 adds the placement read and write, L-2b the suspension writer) and a composite-key target in five table definitions, and the P4 admin count key — a grant in none of them",
  );

  /* ── 7. NO MACHINE INGRESS ────────────────────────────────────────────────
   *
   * Counted by name rather than number, so a new endpoint fails the suite whatever it is called.
   */
  const routes = walk("src/app").filter((f) => /\/route\.tsx?$/.test(f));
  assert.deepEqual(
    routes.sort(),
    [
      /* AGENT-TASK-GRANT-1 — a HUMAN door, not a machine one: the signed-in person's own withdrawal, session and
       * Governance authority resolved on the server. Not a server action, because those wait in line. */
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
      /* TRH-25 added the machine ingress the automatic due-scan is triggered through. It is
       * NAMED here rather than pattern-matched, so a SECOND machine route cannot appear
       * without this census failing. */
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
    "no ingress was added by THIS phase — every machine door is named, and the rest are OAuth",
  );

  /* ── 8. NO ESCAPE HATCHES IN THE FILES THIS PHASE OWNS ────────────────────── */
  for (const f of [CONTRACT, PRODUCER, AUTH_BARREL, SERVER_BARREL]) {
    const code = codeOf(read(f));
    for (const escape of ["@ts-ignore", "@ts-expect-error", ": any", "<any>", "as any"]) {
      assert.ok(!code.includes(escape), `${f} contains no \`${escape}\` — the compiler is not silenced`);
    }
  }

  /* ── 9. RELEASED AUTHORITIES ARE BYTE-IDENTICAL ───────────────────────────── */
  /*
   * `src/db/schema/agent.ts` MOVED OUT OF THAT LIST BY SIA-2.6 — and is pinned HARDER here, not
   * released from scrutiny.
   *
   * That phase added the composite-foreign-key anchor `agents_tenant_id_uq`, so byte-identity to
   * `edc303c` is no longer true. Deleting the entry would have been the weak repair: it would let
   * any future edit to the agents table pass unnoticed. Instead the released text is reconstructed
   * forward — apply exactly the KNOWN additions to `edc303c` and require the result to equal the
   * file on disk. Anything else that moved in that file, by a byte, fails here.
   *
   * OSA-1 added two more, and they are declared rather than absorbed: the `foreignKey` import, and
   * the replacement of `department_id`'s UNSAFE single-column reference with a documented plain
   * column whose composite FK lives in the index block. That FK is the repair OSA-0 identified as
   * the milestone's strongest architectural risk — a single-column FK to `departments` that would
   * have let an agent be pointed at another tenant's department the day departments existed.
   */
  {
    const released = execFileSync("git", ["show", "edc303c:apps/dashboard/src/db/schema/agent.ts"], {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    });
    const withImport = released.replace("  timestamp,\n  uuid,", "  timestamp,\n  uniqueIndex,\n  uuid,");
    assert.notEqual(withImport, released, "the uniqueIndex import is the first known addition");
    const withForeignKey = withImport.replace("import {\n  index,", "import {\n  foreignKey,\n  index,");
    assert.notEqual(withForeignKey, withImport, "the foreignKey import is the second (OSA-1)");
    /*
     * AP-1: the name invariant needs `sql` and `check`. Its index and CHECK live inside the table
     * config array, which the reconstruction below already takes from the current file.
     */
    const withAp1Imports = withForeignKey.replace(
      "import {\n  foreignKey,",
      'import { sql } from "drizzle-orm";\nimport {\n  check,\n  foreignKey,',
    );
    assert.notEqual(withAp1Imports, withForeignKey, "the sql and check imports are AP-1's");
    const current = read("src/db/schema/agent.ts");
    /*
     * OSA-1's column change, taken from the file and required to be exactly this shape. AP-2
     * rewrote the column's NOTE (owner: Organization Authority, not Agent Identity) — the column,
     * its type and its FK are unchanged, so only the marker moved.
     */
    const columnStart = current.indexOf("    /**\n     * WHICH DEPARTMENT THIS AGENT IS PLACED IN.");
    const columnEnd = current.indexOf('    name: text("name").notNull(),');
    assert.ok(columnStart > 0 && columnEnd > columnStart, "the department column carries its OSA-1 / AP-2 note");
    const withColumn = withAp1Imports.replace(
      '    departmentId: uuid("department_id").references(() => departments.id),\n',
      current.slice(columnStart, columnEnd),
    );
    assert.notEqual(withColumn, withAp1Imports, "the single-column department FK is gone (OSA-1)");
    const anchorAt = current.indexOf('    uniqueIndex("agents_tenant_id_uq").on(t.tenantId, t.id),');
    assert.ok(anchorAt > 0, "the composite anchor is present");
    const reconstructed = withColumn.replace(
      '  (t) => [index("agents_execution_posture_idx").on(t.executionPosture)],',
      current.slice(
        current.indexOf('  (t) => [\n    index("agents_execution_posture_idx")'),
        current.indexOf("  ],", anchorAt) + "  ],".length,
      ),
    );
    assert.equal(
      current,
      reconstructed,
      "src/db/schema/agent.ts differs from edc303c by EXACTLY the composite anchor, the two " +
        "imports, and OSA-1's department column and its tenant-safe composite FK",
    );
    /*
     * And the added block introduces no COLUMN and no CHECK. Scoped to the table's constraint
     * block — an earlier version sliced the file by a prefix the new import line had already
     * displaced, so it scanned the whole file and accused the column definitions of being the
     * addition.
     *
     * `foreignKey(` LEFT THIS LIST AT OSA-1, and it is the one exception that had to be stated
     * rather than absorbed: the block now carries `agents_tenant_department_fk`, which REPLACED a
     * single-column FK that PostgreSQL could not use to enforce same-tenant. The ban is therefore
     * narrowed to "no SECOND foreign key", by count, so the block cannot quietly grow another one.
     */
    const block = current.slice(current.indexOf("  (t) => ["), current.indexOf("  ],", anchorAt));
    /*
     * `check(` LEFT THIS LIST AT AP-1, by name and by count: exactly one CHECK, `agents_name_visible_chk`,
     * guards the name column the in-service unique index compares. Still no column, no default.
     */
    assert.equal((block.match(/check\(/g) ?? []).length, 1, "exactly one CHECK in the agents block (AP-1)");
    assert.ok(block.includes('check(\n      "agents_name_visible_chk",'), "and it is the AP-1 visible-name CHECK");
    for (const forbidden of ["notNull", "default(", "jsonb(", "text("]) {
      assert.ok(
        !block.includes(forbidden),
        `the agents-table addition introduces no ${forbidden} — it is indexes and one FK repair`,
      );
    }
    assert.equal(
      block.split("foreignKey(").length - 1,
      1,
      "exactly ONE foreign key in the block — OSA-1's tenant-safe department binding, and no other",
    );
    assert.match(
      block,
      /agents_tenant_department_fk[\s\S]*foreignColumns: \[departments\.tenantId, departments\.id\]/,
      "and it binds the tenant and the department together, which is the whole repair",
    );
  }
  /*
   * THE INGRESS, ASSERTED BY PROPERTY RATHER THAN BY BYTES (TRH-25).
   *
   * A sessionless request still reaches `/login` for everything except a closed, enumerated set.
   * The human half of that set is unchanged from the released middleware; the machine half is one
   * path, kept in its OWN list so that a future reader deciding what may join the public list never
   * reasons from a bearer-authenticated endpoint sitting in it.
   */
  {
    const middleware = codeOf(read("src/middleware.ts"));
    const listOf = (name: string): readonly string[] => {
      const found = middleware.match(new RegExp(`${name}\\s*=\\s*\\[([^\\]]*)\\]`));
      assert.ok(found, `${name} exists in the middleware`);
      return found![1]!.split(",").map((s) => s.trim()).filter(Boolean);
    };
    assert.deepEqual(
      listOf("PUBLIC_PREFIXES"),
      /* COMMERCIAL-ACTIVATION-1: + the static pricing page and refund policy, readable signed out. */
      ['"/login"', '"/register"', '"/privacy"', '"/terms"', '"/contact"', '"/pricing"', '"/refund"'],
      "the signed-out HUMAN surface is exactly the released prefixes plus pricing and refunds",
    );
    assert.deepEqual(
      listOf("PUBLIC_EXACT_PATHS"),
      /* AUTH-EMAIL-OWNERSHIP-1: plus the email confirmation landing page, by exact match only. */
      /* ACTIVATION-1: plus the two signed-out password reset pages, by exact match only. */
      ['"/"', '"/verify-email"', '"/forgot-password"', '"/reset-password"'],
      "and the exact-match public list is still closed at the homepage, the email confirmation page and the password reset pages",
    );
    assert.deepEqual(
      listOf("MACHINE_INGRESS_PATHS"),
      /* COMMERCIAL-ACTIVATION-1: + Stripe's webhook, authenticated by the Stripe-Signature HMAC instead of a bearer. */
      ['"/api/observation/scan"', '"/api/machine-delivery/scan"', '"/api/standing-issuance/scan"', '"/api/media-storage/acceptance"', '"/api/standing-research/scan"', /* P5-5 */ '"/api/standing-agent-task/scan"', '"/api/billing/stripe/webhook"'],
      "exactly SIX machine paths skip the session check: the observation due-scan, the delivery scan, the standing issuance scan, the storage acceptance run, the 08:00 research tick and Stripe's signed webhook",
    );
    assert.ok(
      /url\.pathname = "\/login";/.test(middleware) && /NextResponse\.redirect/.test(middleware),
      "everything else without a session is still redirected to /login",
    );
    assert.ok(
      /matcher:\s*\["\/\(\(\?!_next\//.test(middleware) && !/matcher:[^\]]*!api/.test(middleware),
      "and the matcher still covers the whole application, api routes included",
    );
  }

  for (const writer of [
    "src/features/agent-identity/create-durable-agent-identity.server.ts",
    "src/features/agent-identity/retire-durable-agent-identity.server.ts",
  ]) {
    assert.equal(
      execFileSync("git", ["diff", "--name-only", "349e5824^", "349e5824", "--", writer], {
        cwd: ROOT,
        encoding: "utf8",
      }).trim(),
      "",
      `${writer} — PRINCIPAL-FW-1 did not move it`,
    );
    const code = codeOf(read(writer));
    assert.ok(/tenant: TenantContext \| null/.test(code), `${writer} still takes only the human TenantContext`);
    assert.ok(!/MachineExecutionPrincipal/.test(code), `${writer} admits no machine principal`);
  }

  /*
   * AUTH-EMAIL-OWNERSHIP-1: the `auth_identities` schema and the Identity repository are still pinned
   * to `edc303c` BYTE FOR BYTE — except for exactly the regions that phase was authorized to change,
   * each NAMED below and cut out by an exact anchor that must appear exactly once. Anything else that
   * moves in either file still fails here, exactly as before. The regions themselves are then held to
   * the invariants this firewall protects: an identity belongs to a human `users` row, and sign-in
   * resolves only an active, unrevoked LOCAL identity of an active human — never by guessing.
   */
  const cut = (source: string, from: string, to: string | null, label: string): string => {
    const at = source.indexOf(from);
    assert.ok(at >= 0 && source.indexOf(from, at + 1) < 0, `${label}: its anchor appears exactly once`);
    const stop = to === null ? source.length : source.indexOf(to, at + from.length);
    assert.ok(stop >= 0, `${label}: its end anchor exists`);
    return source.slice(0, at) + source.slice(stop);
  };
  const releasedOf = (file: string): string =>
    execFileSync("git", ["show", `edc303c:apps/dashboard/${file}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
  {
    const file = "src/db/schema/auth-identity.ts";
    let current = read(file);
    current = cut(current, "  type AnyPgColumn,\n", "  boolean,", "AEO-1 column type import");
    current = cut(current, 'import { authEmailChallenges } from "./auth-email-challenge";\n', 'import { users }', "AEO-1 challenge import");
    current = cut(current, "    /*\n     * AUTH-EMAIL-OWNERSHIP-1. PROVEN mailbox ownership", "  },\n  (t) => [", "AEO-1 proof columns");
    current = cut(current, '    check(\n      "auth_identities_email_ownership_pair_chk",', "  ],\n);", "AEO-1 pair CHECK");
    assert.equal(current, releasedOf(file), `${file} is byte-identical to edc303c outside the named AEO-1 regions`);
  }
  {
    /* P4 — the session row may gain only the MFA binding: two nullable columns and their CHECK. */
    const file = "src/db/schema/user-session-context.ts";
    const source = read(file);
    let current = source;
    current = cut(current, 'import { authMfaCredentials } from "./platform-operator";\n', "import { companies }", "P4 MFA credential import");
    current = cut(current, "    /*\n     * P4 — set only by the server when this session was elevated", "  },\n  (t) => [", "P4 MFA columns");
    current = cut(current, '    check(\n      "user_session_contexts_mfa_binding_chk",', '    check(\n      "user_session_contexts_tenant_membership_chk",', "P4 MFA binding CHECK");
    assert.equal(current, releasedOf(file), `${file} is byte-identical to edc303c outside the named P4 regions`);
    const columns = source.slice(source.indexOf("    /*\n     * P4 — set only by the server"), source.indexOf("  },\n  (t) => ["));
    const declared = [...codeOf(columns).matchAll(/^ {4}(\w+): /gm)].map((m) => m[1]);
    assert.deepEqual(declared, ["mfaVerifiedAt", "mfaCredentialId"], "P4 adds exactly the two MFA binding columns");
    assert.ok(!/agent|machine|principal/i.test(codeOf(columns)), "the MFA binding names no agent or machine principal");
  }
  {
    const file = "src/features/auth-runtime/identity-repository.server.ts";
    const lookupFrom = (source: string) =>
      source.includes("/**\n * Find the active local identity for an email (sign-in resolution).")
        ? "/**\n * Find the active local identity for an email (sign-in resolution)."
        : "/** Find the active, verified local identity for an email (sign-in resolution). */";
    const lookupTo = "/**\n * Is a human already known to Hebun at this address?";
    const released = releasedOf(file);
    let current = read(file);
    current = cut(current, "\n/*\n * ── AUTH-EMAIL-OWNERSHIP-1: the Identity authority's half", null, "AEO-1 ownership writers");
    assert.equal(
      cut(current, lookupFrom(current), lookupTo, "AEO-1 case-insensitive lookup"),
      cut(released, lookupFrom(released), lookupTo, "released lookup"),
      `${file} is byte-identical to edc303c outside the named AEO-1 regions`,
    );
    const code = codeOf(read(file));
    const lookup = code.slice(code.indexOf("export async function findActiveLocalIdentityByEmail"), code.indexOf("export async function isEmailClaimed"));
    for (const guard of [
      'eq(users.lifecycleStatus, "active")',
      'eq(authIdentities.provider, "local")',
      'eq(authIdentities.status, "active")',
      'eq(authIdentities.lifecycleStatus, "active")',
      "isNull(authIdentities.revokedAt)",
      "rows.find((row) => row.email === typed)",
      "new Set(rows.map((row) => row.userId)).size === 1 ? rows[0] : undefined",
    ]) {
      assert.ok(lookup.includes(guard), `sign-in resolution keeps its guard: ${guard}`);
    }
    assert.ok(!/MachineExecutionPrincipal|agentId|agent_id/.test(code), "the Identity repository names no machine or agent principal");
  }
  assert.ok(
    /userId: uuid\("user_id"\)\s*\.notNull\(\)\s*\.references\(\(\) => users\.id/.test(codeOf(read("src/db/schema/auth-identity.ts"))),
    "an identity still belongs to a human `users` row (NOT NULL foreign key)",
  );

  for (const [file, release] of UNTOUCHED) {
    const released = execFileSync("git", ["show", `${release}:apps/dashboard/${file}`], {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    });
    assert.equal(read(file), released, `${file} is byte-identical to ${release}`);
  }

  /* ── 10. SCHEMA, LEDGER AND HUMAN SUPREMACY UNTOUCHED ─────────────────────── */
  const sqlCount = readdirSync(path.join(ROOT, MIGRATIONS)).filter((f) => f.endsWith(".sql")).length;
  assert.equal(sqlCount, 97, "this phase authored no migration — a type needs none"); /* T2A-RESUME-1: ledger 96 -> 97 (unchecked_agent_drafts, sealed and temporary; additive). */ /* HEBY-COORDINATOR-1: ledger 95 -> 96 (coordination_plans and their steps, insert-only; additive). */ /* AGENT-TASK-GRANT-1: ledger 94 -> 95 (agent_task_data_grants, insert-only; governance domain agent-task-data-grant; additive). */ /* ACTIVATION-1: ledger 93 -> 94 (auth_email_challenge_purpose gains password-reset; the consumed-session CHECK admits a session-less reset; additive). */ /* P5-5: ledger 92 -> 93 (standing_agent_task_authorizations + scheduled_agent_task_runs, governance domain standing-agent-task; additive). */ /* P5-2: ledger 91 -> 92 (tenant_ai_data_use_scopes data_class CHECK gains agent-mandate; additive). */ /* P1 COMMERCIAL-ACTIVATION: ledger 90 -> 91 (billing_accounts + billing_webhook_events, companies.plan default 'founding' + CHECK, founding data step; additive). */ /* P6-4: ledger 89 -> 90 (scheduled_research_runs + standing_research_authorizations (tenant_id, id) unique; additive). */ /* P6-3: ledger 88 -> 89 (tenant_ai_data_use_scopes data_class CHECK gains 'web-search'; additive). */ /* P6-2: ledger 87 -> 88 (standing_research_authorizations + the standing-research governance domain; additive). */ /* P5-BYOK-2: ledger 86 -> 87 (messages.credential_source + credential_integration_id; processor_attestations.owner_tenant_id + attested_by_user_id; control_source CHECK gains tenant-attestation; additive). */ /* P4-OPERATOR-MFA: ledger 85 -> 86 (auth_mfa_credentials + platform_operator_grants + two nullable user_session_contexts columns; additive). */ /* V1-STAGE-5: ledger 84 -> 85 (support_tickets; additive). */ /* V1-STAGE-2: ledger 83 -> 84 (content_publication_intents; additive). */ /* RA-EAI-1: ledger 82 -> 83 (tenant_ai_data_use_scopes purpose CHECK gains 'research'; additive). */ /* RA-AUTH-1: ledger 81 -> 82 (mandate scope CHECK gains 'prepare-research'; work_artifact_type gains 'research-report'; additive). */ /* WORK-UPDATE V1: ledger 77 -> 78 (agent_mandates_scope_subset_chk gains 'set-work-declared-state'; additive). */ /* D1 work-planning: ledger 76 -> 77 (tenant_ai_data_use_scopes purpose CHECK gains 'work-planning'; additive). */ /* L-1b: ledger 75 -> 76 (governance_domain gains 'agent-lifecycle'; additive). */ /* AP-4A: ledger 74 -> 75 (work_domains + agent_mandate_responsibilities + work_items work-scope provenance + agent_mandates (tenant_id, id) unique; additive). */ /* AP-1: ledger 73 -> 74 (agents in-service canonical-name unique index + visible-name CHECK). */ /* SCI-2B: ledger 72 -> 73 (knowledge_nodes.integrity_protected_at_insert: one nullable column + one BEFORE INSERT stamp trigger; no backfill). */ /* SCI-2A: ledger 71 -> 72 (knowledge_nodes version immutability: one trigger function + three triggers; no table, column or data change). */ /* EXTERNAL-AI-DATA-USE-1A: ledger 70 -> 71 (processor_attestations + tenant_ai_data_use_authorizations + tenant_ai_data_use_scopes, two state enums, governance_domain += 'external-ai-data-use'; additive). */ /* SUPPLIED-MEDIA-ACCOUNT-PROVENANCE-1: ledger 68 -> 69 (media_assets.supplied_source_integration_id: one nullable column, one composite FK, one CHECK; additive). */ /* YOUTUBE-WRITE-2: ledger 67 -> 68 (publish-youtube-video joins the recipient-less allowlist of action_execution_attempts_recipient_binding_chk; one CHECK, additive). */ /* MV-6: ledger 66 -> 67 (generation-failed + provider-canceled on the invocation provider_failure CHECK, additive). */ /* MV-5: ledger 65 -> 66 (mp4-normalize-v1 derivation CHECKs on media_assets, additive). */ /* MV-4: ledger 64 -> 65 (async generation lifecycle on media_generation_invocations, additive). */ /* MV-2: ledger 63 -> 64 (media_kind + video facts on media_assets, additive). */ /* MV-0: ledger 57 -> 63 (MEDIA-5, CONTENT-COMPOSE-1, TENANT-ARM-1, PUBLISH-0 x2, MEDIA-SUPPLIED), all additive; the first 57 files still digest to cbf6c4bb4eda57cc. */ /* WEV-1 grew the ledger 44 -> 45; PBGA-1 45 -> 46; CGO-1 46 -> 47 (content-draft + destination). TRH-10 47 -> 48 (the `artifact-review` governance domain); TRH-19 48 -> 49 (`heby_action_requests.proposal_rationale`, one additive nullable column). TRH-21 49 -> 50 (`provider_observations`, one additive table recording what a provider reported, when, and through which connection). TRH-23 50 -> 51 (`standing_observation_authorizations`, one additive table plus the `standing-observation` governance domain: Governance's permission to observe one exact provider read scope, repeatedly, until a later revision withdraws it). TRH-24 51 -> 52 (`provider_observations` gains machine provenance: the human actor pair becomes nullable, `standing_authorization_id` and `invocation_id` arrive, and a CHECK admits exactly one provenance mode — schema EVOLUTION, not purely additive DDL). RUNG 2 PREREQUISITE 53 -> 54 (`tenant_machine_execution_authorizations`, one additive table plus the `machine-execution` governance domain: Governance's permission for ONE TENANT to participate in machine delivery of work a human already authorized — never the authorization of any act, which `action_permits` keeps owning). RUNG 2 54 -> 55 (`standing_mutation_authorizations`, one additive table plus the `standing-mutation` governance domain, plus a nullable `standing_authorization_id` on `action_permits` and `heby_action_requests` and the two decision-uniqueness indexes made PARTIAL on it: one Governance decision still backs at most one ORDINARY permit and approval, and a bounded standing envelope is the decision that it may back several.) */ /* KT-3: ledger 69 -> 70 (governance_domain += 'knowledge-public-use': one ALTER TYPE ... ADD VALUE; additive). */ /* PLAN-FOLLOW-UP-REFERENCE-V1: ledger 78 -> 79 (two insert-only provenance tables; additive). */ /* PLAN-STEP-IDEMPOTENCY-1: ledger 79 -> 80 (heby_action_requests.plan_step_ref, its shape CHECK and the open-plan-step partial unique index; additive). */ /* AUTH-EMAIL-OWNERSHIP-1: ledger 80 -> 81 (auth_email_challenges + two nullable auth_identities proof columns; additive). */
  const journal = JSON.parse(read(path.join(MIGRATIONS, "meta/_journal.json")));
  assert.equal(journal.entries.length, sqlCount, "and the journal agrees with the files on disk");
  const allMigrations = readdirSync(path.join(ROOT, MIGRATIONS))
    .filter((f) => f.endsWith(".sql"))
    .map((f) => read(path.join(MIGRATIONS, f)))
    .join("\n");
  for (const check of HUMAN_ONLY_CHECKS) {
    assert.ok(allMigrations.includes(check), `\`${check}\` still exists`);
  }
  /*
   * AMENDED AT TRH-10. The old form pinned the vocabulary's EXACT SOURCE TEXT, so TRH-10's
   * deliberate second subject — `work_artifact_revision` — failed a test that is not about it.
   * Pinning source text was never the invariant; THE CLOSED SET WAS, so the set is parsed and
   * compared exactly rather than loosened to "no string that looks like X": an undeclared third
   * subject must still fail HERE. The claim this file owns — no principal-shaped Governance subject type exists — is asserted by name underneath.
   */
  const declaredSubjects = [
    ...(codeOf(read("src/features/governance-decision/contracts.ts"))
      .match(/GOVERNANCE_SUBJECT_TYPES: readonly GovernanceSubjectType\[\] = \[([\s\S]*?)\];/)?.[1]
      .matchAll(/"([a-z_]+)"/g) ?? []),
  ].map((m) => m[1]);
  assert.deepEqual(
    declaredSubjects,
    ["knowledge_node", "work_artifact_revision", "media_asset"],
    'governance subject types are exactly ["knowledge_node", "work_artifact_revision", "media_asset"] — a principal cannot become a Governance subject',
  );
  assert.ok(
    !declaredSubjects.some((s) => /^(user|principal|human|membership)$/.test(s)),
    "no principal-shaped Governance subject type exists",
  );

  /* ── 11. THE CENSUS THIS FIREWALL PROTECTS ────────────────────────────────
   *
   * Measured, not inherited. The number is reported rather than pinned to a constant, because it
   * legitimately grows; what must stay true is that every one of them takes the branded type.
   */
  const stampers = walk("src/features").filter((f) =>
    /ByActorType: "human"|ByType: "human"|actorType: "human"/.test(codeOf(read(f))),
  );
  const stampSites = stampers.reduce(
    (total, f) =>
      total + (codeOf(read(f)).match(/ByActorType: "human"|ByType: "human"|actorType: "human"/g) ?? []).length,
    0,
  );
  assert.ok(stampSites > 0 && stampers.length > 0, "the human-stamping census is non-empty");
  /*
   * SCOPED TO PARAMETER POSITION. A first pass matched `tenant:` anywhere and flagged an inert
   * descriptor module that merely declares a FIELD called `tenant` on an interface — it accepts no
   * principal and writes nothing. A rule about what a function is handed has to read parameter
   * lists, not every colon in the file.
   */
  /*
   * THE INVARIANT IS ABOUT ATTRIBUTION, NOT ABOUT SCOPING.
   *
   * Six audit writers take `{ readonly tenantId: string } | null` or `Pick<TenantContext,
   * "tenantId">`: they need a tenant to file a row under and deliberately receive LESS than a
   * principal. That is least privilege and must stay legal. The writers this firewall exists for are
   * the ones that name a HUMAN — they read `tenant.userId` and stamp it beside `actor_type='human'`,
   * and those must receive the branded type or the attribution is unverified.
   */
  const attributing = stampers.filter((f) => /tenant\.userId/.test(codeOf(read(f))));
  assert.ok(attributing.length > 0, "the human-attributing census is non-empty");
  const looseStampers = attributing.filter((f) => {
    const code = codeOf(read(f));
    /*
     * The whole type text, not its first identifier. One audit writer takes
     * `Pick<TenantContext, "tenantId">` — deliberately LESS than a principal, which is least
     * privilege rather than a looser principal, and a first-identifier match called it `Pick`.
     * What matters is that the parameter derives from `TenantContext` at all.
     */
    const params = [...code.matchAll(/\(\s*\n\s+tenant:\s*([^,\n]+)/g)].map((m) => m[1]!);
    return params.length > 0 && params.some((t) => !t.includes("TenantContext"));
  });
  assert.deepEqual(
    looseStampers,
    [],
    "every writer that attributes a human from the context receives the branded `TenantContext`",
  );

  console.log(
    `principal-firewall/human-tenant-context: TenantContext is nominal, 1 mint, 1 production ` +
      `caller, pre-tenant mints nothing, ${stampSites} human-stamping sites across ` +
      `${stampers.length} modules protected without edit`,
  );
}

main();
