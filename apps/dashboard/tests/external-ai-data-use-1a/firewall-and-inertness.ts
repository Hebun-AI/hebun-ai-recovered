/*
 * EXTERNAL-AI-DATA-USE-1A — the static boundary of Release A.
 *
 * THE SUCCESS CONDITION THIS FILE PROVES:
 *   "Release A grants no external-AI capability and changes no runtime behaviour. No code path can
 *    write a processor attestation; nothing edits or deletes a revision; no Heby, origination, model,
 *    media or R2E module reaches the new authority, and the authority reaches none of them; the only
 *    client-crossable writer runs with the recorded policy; no disclosure column was added to any
 *    message, invocation or evidence table; the migration is purely additive; and persisted evidence
 *    no longer claims it was sent to a model."
 *
 * Source and migration text only. No database, no provider.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import * as contracts from "../../src/features/external-ai-data-use/contracts";
import * as schema from "../../src/db/schema/external-ai-data-use";

const ROOT = path.resolve(__dirname, "../..");
const FEATURE = "src/features/external-ai-data-use";

function walk(dir: string): string[] {
  const abs = path.join(ROOT, dir);
  return readdirSync(abs).flatMap((name) => {
    const rel = path.join(dir, name);
    if (name === "node_modules") return [];
    return statSync(path.join(ROOT, rel)).isDirectory() ? walk(rel) : /\.(ts|tsx|mjs)$/.test(name) ? [rel] : [];
  });
}
const read = (rel: string) => readFileSync(path.join(ROOT, rel), "utf8");
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const SRC = walk("src");
const SCRIPTS = walk("scripts");

/* ── 1. The schema's CHECK vocabularies are exactly the contracts' vocabularies. ───────────────── */
assert.deepEqual([...schema.EXTERNAL_AI_SERVICE_SCOPES_SQL], [...contracts.SERVICE_SCOPES]);
assert.deepEqual([...schema.EXTERNAL_AI_PURPOSES_SQL], [...contracts.PURPOSES]);
assert.deepEqual([...schema.EXTERNAL_AI_DATA_CLASSES_SQL], [...contracts.DATA_CLASSES]);
assert.deepEqual([...schema.EXTERNAL_AI_CONTRACT_SURFACES_SQL], [...contracts.CONTRACT_SURFACES]);
assert.deepEqual([...schema.EXTERNAL_AI_TRAINING_SQL], [...contracts.TRAINING_TREATMENTS]);
assert.deepEqual([...schema.EXTERNAL_AI_RETENTION_SQL], [...contracts.RETENTION_CLASSES]);
assert.deepEqual([...schema.EXTERNAL_AI_ZDR_SQL], [...contracts.ZDR_STATES]);
assert.deepEqual([...schema.EXTERNAL_AI_IDENTITY_SQL], [...contracts.IDENTITY_STATUSES]);
assert.deepEqual([...schema.EXTERNAL_AI_CONTROL_SOURCES_SQL], [...contracts.ATTESTATION_CONTROL_SOURCES]);

/*
 * ── 2. NO ATTESTATION WRITER EXISTS — except the B1A admission ceremony. ─────────────────────────
 *
 * Release A shipped with no writer at all. EXTERNAL-AI-DATA-USE-B1A (Director-approved) adds
 * exactly ONE: the root possession ceremony's library, which INSERTs revisions and nothing else.
 * The exception is one named file; src/ stays writer-free, and no file may update or delete.
 */
const ATTESTATION_CEREMONY_WRITER = "scripts/lib/processor-attestation.ts";
/*
 * P5 BYOK B6 (Director, 2026-11-11) adds exactly one more: the tenant's own-account attestation,
 * written by a Governance holder of that tenant, owner-bound by CHECK, never a platform row.
 */
const TENANT_ATTESTATION_WRITER = "src/features/external-ai-data-use/attest-tenant-anthropic-account.server.ts";
for (const file of [...SRC, ...SCRIPTS]) {
  const code = stripComments(read(file));
  if (file !== ATTESTATION_CEREMONY_WRITER && file !== TENANT_ATTESTATION_WRITER) {
    assert.ok(!/insert\(\s*processorAttestations\b/.test(code), `${file} must not insert a processor attestation`);
    assert.ok(!/into\s+"?(public"?\.)?"?processor_attestations/i.test(code), `${file} must not insert a processor attestation by SQL`);
  }
  for (const table of ["processorAttestations", "tenantExternalAiDataUseAuthorizations", "tenantExternalAiDataUseAuthorizationScopes"]) {
    assert.ok(!new RegExp(`update\\(\\s*${table}\\b`).test(code), `${file}: ${table} is never updated in place`);
    assert.ok(!new RegExp(`delete\\(\\s*${table}\\b`).test(code), `${file}: ${table} is never deleted from`);
  }
}

/* ── 3. RUNTIME ISOLATION: exactly two modules outside the feature reach it. ──────────────────── */
const importers = SRC.filter(
  (f) => !f.startsWith(FEATURE) && /from\s+["']@\/features\/external-ai-data-use\//.test(read(f)),
).sort();
/*
 * EXTERNAL-AI-DATA-USE-B2 connected the runtime, on purpose: the generator — the one seam every path
 * to the Claude transport passes — consults the gate, and the answer path declares what it discloses.
 * Nothing else outside the feature reaches it.
 */
assert.deepEqual(
  importers,
  [
    "src/app/(dashboard)/governance/authority/actions.ts",
    /* ORGANIZATION-READINESS-2 — the page reads the assistance view; it holds no writer. */
    "src/app/(dashboard)/governance/authority/page.tsx",
    /* ACTIVATION-1 — /home's first-run notice reads the released assistance decision view (read only). */
    "src/app/(dashboard)/home/page.tsx",
    /* ORGANIZATION-READINESS-2 — the decision card imports two TYPES only (pinned below). */
    "src/components/governance-authority/ai-assistance-decision-card.tsx",
    /* T2A-RESUME-1 — a kept draft asks the released gate again and is used only under the same decision; it writes nothing here. */
    "src/features/agent-draft-check/held-draft.server.ts",
    /* RA-PREP-1 — the research seam asks the released gate before the model; it writes nothing here. */
    "src/features/agent-work/assign-research-report.server.ts",
    "src/features/governance-audit/external-ai-disclosure-audit.server.ts",
    "src/features/governance-decision/decision-authority.server.ts",
    "src/features/heby-answer/model-answer.server.ts",
    "src/features/heby-answer/model-facing-projection.ts",
    "src/features/heby-commands/ai-operational-plan.server.ts",
    "src/features/heby-commands/operational-plan-candidate.ts",
    "src/features/heby-commands/operational-planning-projection.server.ts",
    "src/features/heby-model/heby-model-generation.server.ts",
    /* ORGANIZATION-READINESS-1 — reads this tenant's effective authorization for the readiness card. Read only. */
    "src/features/organization-readiness/read-organization-readiness.server.ts",
    "src/features/origination-availability/read-origination-availability.server.ts",
    /*
     * P5 BYOK — the own-key page's two acts compose the released writers (tenant attestation, the
     * Governance authorization) and readers (the platform assistance view gates "stop using my key").
     */
    "src/features/provider-anthropic/byok-account-terms.server.ts",
    /* P6-4 (D9) — the scheduled research run asks the same gate before the model, for the authorization's tenant. */
    /* P5-5 — the scheduled agent task, the same seam and ceiling. */ "src/features/standing-agent-task/scheduled-agent-task.server.ts", "src/features/standing-research-authority/scheduled-research.server.ts",
  ],
  "only the Governance writer, the decision vocabulary, the generator's gate, the answer's declaration, the decision's audit evidence, WF-1's read-only availability projection, the readiness card's read-only composition, the operational planning projection and plan-candidate contract checks, the AI planning runtime's declaration and the research seam's preflight reach the authority",
);
/*
 * CONTROLLED AGENT REASONING · PHASE 4 — the AI planning runtime DECLARES what it would disclose
 * (work-planning × operational-record), as the answer and origination paths do. It reads the purpose
 * vocabulary to know whether that purpose exists and imports the declaration TYPE; it never imports
 * the gate, the composer, the policy or a writer. The generator's gate decides.
 */
assert.deepEqual(
  [...read("src/features/heby-commands/ai-operational-plan.server.ts").matchAll(/from\s+["'](@\/features\/external-ai-data-use\/[^"']+)["']/g)].map((m) => m[1]),
  ["@/features/external-ai-data-use/authorize-external-ai-disclosure.server", "@/features/external-ai-data-use/contracts"],
  "the AI planning runtime imports the declaration type and the purpose vocabulary only",
);
assert.match(
  read("src/features/heby-commands/ai-operational-plan.server.ts"),
  /import type \{ ExternalAiDisclosureDeclaration \} from "@\/features\/external-ai-data-use\/authorize-external-ai-disclosure\.server";/,
  "…the declaration as a type, never the gate",
);
/*
 * CONTROLLED AGENT REASONING · PHASE 2 — the operational planning projection checks what it built
 * against the `operational-record` contract (EAI-OPERATIONAL-RECORD-1). It imports the contract and
 * nothing else from the authority: no gate, no policy, no composer, no writer. It decides no
 * disclosure, declares no purpose and dispatches nothing; its own suite proves nothing at runtime
 * imports it (tests/heby-operational-planning-projection).
 */
assert.deepEqual(
  [...read("src/features/heby-commands/operational-planning-projection.server.ts").matchAll(/from\s+["'](@\/features\/external-ai-data-use\/[^"']+)["']/g)].map((m) => m[1]),
  ["@/features/external-ai-data-use/operational-record-contract"],
  "the operational planning projection imports the operational-record contract and nothing else from the authority",
);
/*
 * CONTROLLED AGENT REASONING · PHASE 3 — the plan-candidate validator re-checks the projection it is
 * given and reads the declared-state vocabulary from the same contract. Pure; no gate, no policy, no
 * dispatch. Its suite proves nothing at runtime imports it (tests/heby-operational-planning-projection).
 */
assert.deepEqual(
  [...read("src/features/heby-commands/operational-plan-candidate.ts").matchAll(/from\s+["'](@\/features\/external-ai-data-use\/[^"']+)["']/g)].map((m) => m[1]),
  ["@/features/external-ai-data-use/operational-record-contract"],
  "the plan-candidate validator imports the operational-record contract and nothing else from the authority",
);
/*
 * WF-1 — the availability projection asks the gate for its decision and READS it; it writes no
 * evidence and dispatches nothing. Its whole import graph is pinned writer-free in
 * tests/wf1-origination-recommendation/firewall-and-surface.ts. It is not an origination module:
 * `agent-origination/` stays forbidden from importing this authority, below.
 */
/* APF-5 — the audit writer records evidence; it imports the evidence TYPE and nothing that decides. */
assert.deepEqual(
  [...read("src/features/governance-audit/external-ai-disclosure-audit.server.ts").matchAll(/from\s+["'](@\/features\/external-ai-data-use\/[^"']+)["']/g)].map((m) => m[1]),
  ["@/features/external-ai-data-use/authorize-external-ai-disclosure.server"],
  "the audit writer imports nothing from the authority but the evidence type",
);
assert.match(
  read("src/features/governance-audit/external-ai-disclosure-audit.server.ts"),
  /import type \{ ExternalAiDisclosureEvidence \} from "@\/features\/external-ai-data-use\/authorize-external-ai-disclosure\.server";/,
  "the audit writer imports only the evidence type — never the gate, the composer or the policy",
);
assert.ok(
  !/from\s+["']@\/features\/external-ai-data-use\/(?!contracts["'])/.test(read("src/features/governance-decision/decision-authority.server.ts")),
  "the decision authority imports the vocabulary only",
);
const B2_RUNTIME = new Set(["src/features/heby-answer/model-answer.server.ts", "src/features/heby-answer/model-facing-projection.ts", "src/features/heby-model/heby-model-generation.server.ts"]);
for (const forbidden of ["heby-answer", "agent-origination", "heby-model", "heby-model-live", "media-assets", "media-generation-live", "heby-provider-ops", "relevance-judge"]) {
  for (const file of SRC.filter((f) => f.startsWith(`src/features/${forbidden}/`) && !B2_RUNTIME.has(f))) {
    assert.ok(!/from\s+["']@\/features\/external-ai-data-use\//.test(read(file)), `${file} does not import the data-use authority`);
  }
}

/* ── 4. …and the authority reaches no runtime, transport, R2E or action module. ───────────────── */
for (const file of SRC.filter((f) => f.startsWith(FEATURE))) {
  const code = stripComments(read(file));
  for (const forbidden of [
    "@/features/heby-model",
    "@/features/heby-answer",
    "@/features/agent-origination",
    "@/features/action-authorization",
    "@/features/action-execution",
    "@/features/heby-provider-ops",
    "@/features/media-",
    "provider-connectivity",
    "provider_connectivity",
  ]) {
    assert.ok(!code.includes(forbidden), `${file} must not import ${forbidden}`);
  }
}

/* ── 5. The client-crossable writer runs with the RECORDED policy, always. ─────────────────────── */
/*
 * ORGANIZATION-READINESS-2 (2026-10-23): the actions no longer take scopes from the client. They call
 * the assistance composer with exactly (tenant, input); the composer fixes the purpose to `assistance`,
 * reads the pairs off the recorded policy and is the only src caller of the writer. Neither can be
 * handed a policy.
 */
const action = read("src/app/(dashboard)/governance/authority/actions.ts");
assert.ok(!action.includes("platform-disclosure-policy"), "the action cannot even name a policy");
assert.ok(!/(authorize|withdraw)TenantExternalAiDataUse\(/.test(stripComments(action)), "the action never calls the writer directly");
const actionCalls = stripComments(action).match(/(authorize|withdraw)AssistanceDataUse\(tenant, \{[\s\S]*?\n {2}\}\);/g) ?? [];
assert.equal(actionCalls.length, 2, "two composer calls, each with exactly (tenant, input)");
for (const call of actionCalls) assert.ok(!/policy|getDb|scopes|purpose/.test(call), "no deps, scope or purpose crosses from the action");
const composer = stripComments(read(`${FEATURE}/assistance-data-use.server.ts`));
const byokComposer = stripComments(read("src/features/provider-anthropic/byok-account-terms.server.ts"));
assert.ok(!/policy\s*:/.test(byokComposer), "the own-key composer never hands the writer a policy");
assert.match(byokComposer, /scopes: nextRevisionScopes\(assistanceScopePairs\(\), researchInForce\)/, "its pairs are the recorded policy's assistance pairs, plus research already in force (P6, 2026-11-16)");
/* P6 production acceptance: own-account research pairs are read off the recorded policy, never typed. */
assert.match(byokComposer, /RECORDED_PLATFORM_DISCLOSURE_POLICY\.allowedCells\s*\.filter\(\(c\) => c\.serviceScope === ANTHROPIC_MESSAGES_SCOPE && c\.purpose === RESEARCH/, "research pairs come from the recorded policy");
assert.ok(!/dataClass: "(conversation|web-search)"/.test(byokComposer), "no research pair is typed by hand");
assert.ok(!/policy\s*:/.test(composer), "the composer never hands the writer a policy");
assert.match(composer, /RECORDED_PLATFORM_DISCLOSURE_POLICY\.allowedCells/, "its pairs are read off the recorded policy");
assert.match(composer, /cell\.purpose === PURPOSE/);
assert.match(composer, /const PURPOSE = "assistance" as const/);
const writerCallers = SRC.filter((f) => /\b(authorize|withdraw)TenantExternalAiDataUse\(/.test(stripComments(read(f)))).sort();
assert.deepEqual(
  writerCallers,
  /*
   * P5 BYOK — the own-key page's composer calls the writer too, under the same rules: pairs read off the
   * recorded policy (`assistanceScopePairs`), no policy handed in, the tenant's own account only.
   */
  [`${FEATURE}/assistance-data-use.server.ts`, `${FEATURE}/authorize-tenant-external-ai-data-use.server.ts`, "src/features/provider-anthropic/byok-account-terms.server.ts"],
  "in src, only the assistance composer and the own-key composer call the writer",
);
assert.deepEqual(
  [...read("src/components/governance-authority/ai-assistance-decision-card.tsx").matchAll(/from\s+["'](@\/features\/external-ai-data-use\/[^"']+)["']/g)].map((m) => m[1]),
  ["@/features/external-ai-data-use/assistance-data-use.server", "@/features/external-ai-data-use/contracts"],
);
assert.ok(
  [...read("src/components/governance-authority/ai-assistance-decision-card.tsx").matchAll(/^import .*@\/features\/external-ai-data-use\/.*$/gm)].every((m) => /^import type /.test(m[0])),
  "the client card imports types only from the authority",
);
assert.match(
  read(`${FEATURE}/authorize-tenant-external-ai-data-use.server.ts`),
  /deps\.policy \?\? RECORDED_PLATFORM_DISCLOSURE_POLICY/,
  "the writer's default is the recorded policy",
);
assert.ok(!/tenantId\s*[:?]/.test(action.split("EXTERNAL-AI-DATA-USE-1A")[1] ?? ""), "no tenant parameter");

/* ── 6. AMENDMENT 1: no disclosure provenance was added anywhere in Release A. ─────────────────── */
for (const file of [
  "src/db/schema/conversation.ts",
  "src/db/schema/heby-origination-invocation.ts",
  "src/db/schema/heby-answer-evidence.ts",
  "src/db/schema/heby-answer-source-evidence.ts",
  "src/db/schema/media-asset.ts",
]) {
  const code = stripComments(read(file));
  assert.ok(!/data_use|disclosed|attestation/i.test(code), `${file} carries no disclosure column in Release A`);
}

/* ── 7. The persisted evidence no longer claims it reached a model. ───────────────────────────── */
const answer = read("src/features/heby-answer/model-answer.server.ts");
assert.ok(!answer.includes("admitted to the model's grounding context"), "the misleading claim is gone");
assert.match(answer, /does NOT claim the evidence was sent to an external model/);

/* ── 8. THE MIGRATION IS PURELY ADDITIVE. ──────────────────────────────────────────────────────── */
const migrations = readdirSync(path.join(ROOT, "src/db/migrations")).filter((f) => f.endsWith(".sql")).sort();
/* SCI-2A: no longer the newest migration; found by name. */
const mine = migrations.find((f) => /_external_ai_data_use_authority\.sql$/.test(f))!;
assert.match(mine, /_external_ai_data_use_authority\.sql$/);
const sql = read(`src/db/migrations/${mine}`);
/* Every statement is one of five additive shapes — no DROP, RENAME, backfill or data change. */
for (const statement of sql.split("--> statement-breakpoint").map((s) => s.trim()).filter(Boolean)) {
  assert.match(
    statement,
    /^(CREATE TYPE "public"\.|ALTER TYPE "public"\."governance_domain" ADD VALUE |CREATE TABLE "|ALTER TABLE "[a-z_]+" ADD CONSTRAINT "|CREATE (UNIQUE )?INDEX ")/,
    `additive statement only: ${statement.slice(0, 80)}`,
  );
}
const alteredTables = [...sql.matchAll(/ALTER TABLE "([a-z_]+)"/g)].map((m) => m[1]);
assert.ok(alteredTables.length > 0);
for (const table of alteredTables) {
  assert.ok(
    ["processor_attestations", "tenant_ai_data_use_authorizations", "tenant_ai_data_use_scopes"].includes(table!),
    `the migration alters only its own new tables (saw ${table})`,
  );
}
assert.deepEqual(
  [...sql.matchAll(/ALTER TYPE "public"\."([a-z_]+)" ADD VALUE '([a-z-]+)'/g)].map((m) => `${m[1]}:${m[2]}`),
  ["governance_domain:external-ai-data-use"],
  "one enum value is added, and it is the Governance domain",
);
assert.ok(!/NOT VALID/i.test(sql), "no NOT VALID constraint (EXTERNAL-AI-DATA-USE-1-DESIGN §15)");

console.log("PASS external-ai-data-use-1a firewall-and-inertness");
