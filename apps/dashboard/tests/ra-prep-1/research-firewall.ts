/*
 * RA-PREP-1 — the research preparation seam's boundaries, read from the source. Pure: no database, no
 * model, no network.
 *
 *   F1 research-report write authority: the research writer is imported by the research seam alone, and
 *      its input has no type field — the type is the writer's constant
 *   F2 every reviser refuses a research report, from the type read under the artifact lock
 *   F3 the seam reaches only these authorities; it reaches no proposal, permit, decision, execution,
 *      evidence-link or provider-transport module, and calls no web-search tool itself
 *   F10 P6-3: the web-search tool is requested only under its own data-use decision (research × web-search),
 *      asked before the model, and the generator refuses a search no decision authorized
 *   F4 the purpose: the seam's input names none; it is the capability's declaration; only this seam sets
 *      the gateway's purpose option, which admits research alone and grounds research on nothing
 *   F5 order: every authority is asked before the model
 *   F6 research runs only through the standing research authorization runner (P6-2)
 *   F8 provenance: the writer asks the filing condition on its own transaction; the research writer cannot be
 *      called without one; the provenance row is never best-effort
 *   F9 P6-2: the standing research authorization is append-only with one writer; its kill switch is read
 *      first by the scheduled gate and is not production-reachable through the generic ceremony
 *   F7 unsourced: the unsourced brief forbids citations and links; the classification says so; the label
 *      is neutral since P6-3 (the report's own SOURCING line says which);
 *      the capability declares only the question as input
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { agentWorkCapability } from "../../src/features/agent-work/capabilities";
import { RESEARCH_BRIEF, RESEARCH_REPORT_PREPARATION_BRIEF, SOURCED_RESEARCH_BRIEF, SOURCED_RESEARCH_REPORT_PREPARATION_BRIEF } from "../../src/features/agent-work/assign-research-report.server";
import { HEBY_MODEL_SYSTEM_INSTRUCTIONS, HEBY_WEB_RESEARCH_SYSTEM_INSTRUCTIONS, systemInstructionsFor } from "../../src/features/heby-answer/model-answer.server";
import { WORK_ARTIFACT_PREPARATION_INTENT } from "../../src/features/work-artifacts/prepare-work-artifact.server";
import { RESEARCH_REPORT_SOURCING } from "../../src/features/work-artifacts/contracts";
import { ARTIFACT_TYPE_LABELS } from "../../src/components/layout/heby/heby-work-draft-affordance";

const ROOT = path.resolve(__dirname, "../..");
const read = (rel: string) => readFileSync(path.join(ROOT, rel), "utf8");
const files = (dir: string): string[] =>
  readdirSync(path.join(ROOT, dir)).flatMap((entry) => {
    const rel = path.join(dir, entry);
    return statSync(path.join(ROOT, rel)).isDirectory() ? files(rel) : /\.(ts|tsx)$/.test(entry) ? [rel] : [];
  });
const SRC = files("src");
const naming = (needle: RegExp) => SRC.filter((f) => needle.test(read(f))).sort();

const SEAM = "src/features/agent-work/assign-research-report.server.ts";
const WRITER = "src/features/work-artifacts/write-work-artifacts.server.ts";
const seam = read(SEAM);
const writer = read(WRITER);

/* ── F1 ── */
assert.deepEqual(naming(/import \{[^}]*\bcreateResearchReportFromResearchPreparation\b[^}]*\} from/), [SEAM], "F1: only the research seam imports the research writer");
assert.deepEqual(naming(/(?<!function )createResearchReportFromResearchPreparation\(/), [SEAM], "F1: and only it calls it");
const researchInput = writer.match(/export interface CreateResearchReportInput \{([\s\S]*?)\}/)?.[1] ?? "";
assert.ok(researchInput && !/artifactType/.test(researchInput), "F1: the research writer's input carries no type");
assert.match(writer, /artifactType: RESEARCH_REPORT_ARTIFACT_TYPE \},[\s\S]{0,120}validateResearchReportInput,/, "F1: the writer fixes the type and chooses its own validator");
assert.match(writer, /validate: typeof validateWorkArtifactInput = validateWorkArtifactInput,/, "F1: every other entry point meets the general validator");

/* ── F2 ── */
assert.match(writer, /artifactType: workArtifacts\.artifactType,\s*\}\)\s*\.from\(workArtifacts\)[\s\S]*?\.for\("update"\)/, "F2: the type is read under the artifact lock");
assert.match(writer, /if \(!isWorkArtifactType\(artifact\.artifactType\)\) return refused\("artifact-type-not-revisable"\);/, "F2: and a research report takes no revision");

/* ── F3 ── */
const imports = [...seam.matchAll(/from "([^"]+)"/g)].map((m) => m[1]).sort();
assert.deepEqual(
  imports,
  [
    "./assign-work-draft.server",
    "./capabilities",
    /* P6-3 — the pure sourced-report composition over what the provider returned. */
    "./sourced-research-report",
    /* P6-1 — the advisory lock for one research per (work, agent) at a time, as the work-draft seam takes it. */
    "@/db/client.server",
    "@/features/agent-identity/read-durable-agent-identity.server",
    "@/features/agent-mandate/read-agent-mandate.server",
    "@/features/auth/tenant/tenant-context",
    "@/features/external-ai-data-use/authorize-external-ai-disclosure.server",
    "@/features/governance-audit/research-report-audit.server",
    "@/features/governance-decision/authority-read.server",
    "@/features/heby-answer/model-answer.server",
    "@/features/heby-model/model-connectivity-environment.server",
    /* P6-3 — the per-request search ceiling (a constant; the transport refuses more). */
    "@/features/heby-model/web-research-trace",
    "@/features/heby-provider-ops/provider-connectivity-control.server",
    "@/features/heby-runtime/contracts",
    "@/features/heby-runtime/instruction-channel",
    /* P6 D4 — the tenant's own-key read (no secret) and the own-key-only dispatch selector. */
    "@/features/provider-anthropic/model-credential.server",
    "@/features/work-artifacts/agent-authorship.server",
    "@/features/work-artifacts/prepare-work-artifact.server",
    "@/features/work-artifacts/write-work-artifacts.server",
    "drizzle-orm",
  ],
  "F3: the seam reaches only these authorities (a new reach is a deliberate edit here)",
);
assert.doesNotMatch(
  seam,
  /heby-action-inlet|action-authorization\/decide|governed-machine-execution|standing-mutation|organizational-work\/write-work|declareWorkEvidenceReference|heby-model-live|claude-http-transport|web_search|fetch\(/,
  "F3: no proposal, decision, execution, evidence link, transport or web-search tool of its own",
);

/* ── F10 ── P6-3: the seam asks for the gateway's web search in exactly ONE place, under its own decision. */
assert.equal(seam.split("webSearch:").length - 1, 1, "F10: one request for web search");
assert.match(
  seam,
  /\.\.\.\(sourced \? \{ webSearch: \{ maxUses: researchWebSearchMaxUses\(env\) \} \} : \{\}\)/,
  "F10: and only when the run is sourced",
);
assert.match(
  seam,
  /const sourcedDecision = await ask\(\[\.\.\.DATA_USE\.dataClasses, DATA_USE\.webSearchDataClass\]\);\s*const sourced = sourcedDecision\?\.disposition === "authorized" && sourcedDecision\.authorizedDataClasses\.includes\(DATA_USE\.webSearchDataClass\);/,
  "F10: sourced means the data-use authority authorized research × web-search as a required class",
);
assert.equal(agentWorkCapability("prepare-research-report").dataUse.purpose, "research");
{
  const generator = read("src/features/heby-model/heby-model-generation.server.ts");
  assert.match(
    generator,
    /request\.webSearch &&\s*\(!declaration\?\.dataClasses\.includes\("web-search"\) \|\| declaration\.optionalDataClasses\?\.includes\("web-search"\)\)\s*\) \{\s*return unavailable\("DATA_USE_NOT_AUTHORIZED"\);/,
    "F10: the generator refuses a search that is not a REQUIRED declared class, before any decision",
  );
  assert.match(
    generator,
    /if \(request\.webSearch && !decision\.authorizedDataClasses\.includes\("web-search"\)\) \{\s*return unavailable\("DATA_USE_NOT_AUTHORIZED"\);/,
    "F10: and a decision that did not authorize it",
  );
  const gateway = read("src/features/heby-answer/model-answer.server.ts");
  assert.match(gateway, /const webSearch = briefApplied && options\.dataUsePurpose === "research" \? options\.webSearch : undefined;/, "F10: the gateway honours it for a research preparation only");
  assert.match(gateway, /\.\.\.\(webSearch \? \(\["web-search"\] as const\) : \[\]\),/, "F10: and declares web-search for it");
  /* The seam asks; the gateway and the client only carry the request onward. */
  assert.deepEqual(
    naming(/webSearch: \{ maxUses/),
    /* P6-4 (D9) — the scheduled run asks under the same decision rule (F11). */
    [SEAM, "src/features/heby-answer/model-answer.server.ts", "src/features/heby-model/claude-model-client.ts", "src/features/standing-research-authority/scheduled-research.server.ts"].sort(),
    "F10: no other caller asks for a search",
  );
}

/* ── F4 ── */
const inputShape = seam.match(/export interface AssignResearchReportInput \{([\s\S]*?)\}/)?.[1] ?? "";
assert.deepEqual([...inputShape.matchAll(/readonly (\w+)/g)].map((m) => m[1]), ["workItemId", "agentId", "question", "title"], "F4: ids and words only — no purpose, tenant or class");
assert.match(seam, /const declared = CAPABILITY\.dataUse;\s*if \(declared\.purpose !== "research"\) throw/, "F4: the purpose is the capability's, and a non-research declaration is a broken contract");
assert.match(seam, /purpose: DATA_USE\.purpose, dataClasses \}/, "F4: the preflight declares the capability's purpose");
/* P6-3 — and exactly the capability's classes: the question, plus web-search only for the sourced decision. */
assert.match(seam, /: await ask\(DATA_USE\.dataClasses\);/, "F4: the unsourced preflight asks exactly the capability's classes");
assert.match(seam, /dataUsePurpose: DATA_USE\.purpose,/, "F4: and so does the model request");
assert.deepEqual(naming(/dataUsePurpose:/), [SEAM], "F4: only the research seam sets the gateway's purpose option");
const answer = read("src/features/heby-answer/model-answer.server.ts");
assert.match(answer, /readonly dataUsePurpose\?: "research";/, "F4: the option admits research alone");
assert.match(answer, /resolveSources\(options\.dataUsePurpose === "research" \|\| options\.granted \? \[\] : workspaceSourceClasses\(context\), overview\)/, "F4: research grounds on nothing");
assert.match(seam, /\{ prompt: question, route: `\/\$\{WORK_ARTIFACT_OWNER_WORKSPACE\}` \}/, "F4: the question alone — no earlier conversation is carried");

/* ── F5 ── */
const at = (needle: string) => {
  const i = seam.indexOf(needle);
  assert.ok(i > 0, `F5: ${needle} is present`);
  return i;
};
const model = at("(deps.answer ?? answerHebyModelRequest)(");
for (const step of ["readTarget(tenant", "resolveGovernanceAuthority)(tenant)", "eligibleAgents(tenant, workScope, deps, CAPABILITY)", "resolveAgentAuthorship(tenant", "resolveClaudeDirectorEnabled)()", "authorizeExternalAiDisclosure(d, o, m, {}, a)", "resolveTenantModelCredential)(tenant"]) {
  assert.ok(at(step) < model, `F5: ${step} is asked before the model`);
}
assert.ok(at("readEffectiveAgentMandate(tenant, agent.agentId, { getDb: deps.getDb })") < model, "F5: the authorizing mandate revision is read before the model");
assert.ok(seam.lastIndexOf("resolveGovernanceAuthority)(tenant)") > model, "F5: Governance authority is asked again after the model");
const filing = at("async (tx, created) => {");
assert.ok(filing > model, "F5: the filing condition runs after the model");
assert.ok(at("readEffectiveAgentMandate(tenant, agent.agentId, { getDb: () => tx })") > filing, "F5: the mandate is re-read INSIDE the filing transaction");
assert.match(seam, /now\.mandate\?\.mandateId !== mandateRevision\.mandateId\) return false;/, "F5: only under the revision the dispatch rested on");
assert.ok(at("refuseOutsideAgentWorkCapability(CAPABILITY, now, workScope)") > filing, "F5: and the ceiling is asked of it there");
assert.ok(at("recordResearchReportFiled(tx,") > filing, "F5: the provenance row is appended on the filing transaction");
/* P6-1 — the model call lives inside the locked body, which is entered only after the lock is taken. */
assert.ok(at("const researchUnderLock = async") < model, "F5: the model call is inside the locked body");
assert.equal(seam.split("researchUnderLock()").length - 1, 1, "F5: the locked body has one entry");
assert.ok(at("pg_try_advisory_xact_lock(") < at("return researchUnderLock();"), "F5: entered only after the lock is taken");
assert.match(seam, /locked !== true\) \{\s*return \{ status: "refused", reason: "research-in-progress" \} as const;/, "F5: a held lock refuses before the model");
/* F8 — the writer runs the condition inside its transaction, and the research writer cannot be called without one. */
assert.match(writer, /filingCondition && !\(await filingCondition\(tx as unknown as ControlPlaneDatabase, \{ artifactId, revisionNo: 1 \}\)\)\)/, "F8: asked on the creating transaction, inside it");
assert.match(writer, /deps: WorkArtifactWriteDeps,\s*\/\*[^*]*\*\/\s*filingCondition: ResearchFilingCondition,/, "F8: the research writer requires a filing condition");
const audit = read("src/features/governance-audit/research-report-audit.server.ts");
assert.doesNotMatch(audit, /catch/, "F8: the provenance row is not best-effort — a failure rolls the report back");
assert.ok(at("LINK.test(content)") < at("createResearchReportFromResearchPreparation("), "F5: a linked reply is refused before filing");

/* ── F6 ── P6-1 (D8) opened ONE door; P6-2 put it behind the standing research authorization. The Heby
 * actions import only the read (`readResearchChoices`); the ONE caller of the seam is the standing-research
 * runner, which supplies the brief from the revision in force and re-reads it inside the filing transaction. */
assert.deepEqual(
  SRC.filter((f) => /import \{[^}]*\} from "[^"]*assign-research-report[^"]*"/.test(read(f)) && !/import type \{[^}]*\} from "[^"]*assign-research-report/.test(read(f))).sort(),
  /* P6-4 — the scheduled run imports the seam's briefs, link rule and search cap (constants); it never calls the seam (below). */
  ["src/app/(dashboard)/heby/work-state-origination-actions.ts", "src/features/standing-research-authority/scheduled-research.server.ts", "src/features/standing-research-authority/standing-research.server.ts"],
  "F6: the Heby actions (read only), the standing-research runner and the scheduled run are the only runtime importers of the research seam",
);
assert.ok(
  !/\bassignResearchReport\b/.test(read("src/app/(dashboard)/heby/work-state-origination-actions.ts")),
  "F6: the Heby actions cannot run research except through the standing authorization",
);
assert.deepEqual(
  SRC.filter((f) => /(?<!function )\bassignResearchReport\)?\(/.test(read(f))).sort(),
  ["src/features/standing-research-authority/standing-research.server.ts"],
  "F6: and the standing-research runner is the only caller",
);
{
  const runner = read("src/features/standing-research-authority/standing-research.server.ts");
  assert.match(runner, /question: inForce\.brief, title: inForce\.title/, "F6: the question is the authorized brief, never caller text");
  assert.match(runner, /standingAuthorizationHolds: async \(tx\)/, "F6: the runner re-reads the authorization inside the filing transaction");
}

/* ── F9 ── P6-2: the standing research authorization is append-only, has ONE writer, and its kill switch
 * is local-only until P6-4's Director decision. */
assert.deepEqual(
  naming(/\b(update|delete)\(standingResearchAuthorizations\)|onConflictDo\w*\(/).filter((f) => read(f).includes("standingResearchAuthorizations")),
  [],
  "F9: no update, delete or upsert against standing_research_authorizations anywhere in src",
);
assert.deepEqual(
  naming(/\.insert\(standingResearchAuthorizations\)/),
  ["src/features/standing-research-authority/standing-research.server.ts"],
  "F9: one writer",
);
{
  const contracts = read("src/features/standing-research-authority/contracts.ts");
  assert.ok(!/^import /m.test(contracts), "F9: the contracts module is client-safe — it imports nothing");
  const lib = read("scripts/lib/provider-connectivity.ts");
  const generic = lib.slice(lib.indexOf("export const GENERIC_PRODUCTION_REACHABLE_KEYS"));
  assert.ok(lib.slice(0, lib.indexOf("export const GENERIC_PRODUCTION_REACHABLE_KEYS")).includes("  RESEARCH_SCHEDULE_CONTROL_KEY,"), "F9: the research-schedule switch is in the local vocabulary");
  assert.ok(generic.slice(0, generic.indexOf("]);")).includes("  RESEARCH_SCHEDULE_CONTROL_KEY,"), "F9: and production-reachable through the generic ceremony (Director, 2026-11-16) — reachable is not armed");
  const runner = read("src/features/standing-research-authority/standing-research.server.ts");
  const gate = runner.slice(runner.indexOf("export async function admitScheduledResearch"));
  assert.ok(gate.indexOf("research-schedule-disabled") < gate.indexOf("readEffectiveWithin"), "F9: the scheduled gate reads the kill switch before the lineage");
}

/* ── F7 ── */
assert.equal(RESEARCH_REPORT_SOURCING, "UNSOURCED RESEARCH DRAFT");
/* P6-3 — a research report may now be sourced; the label is neutral and the report's SOURCING line says which. */
assert.equal(ARTIFACT_TYPE_LABELS["research-report"], "Research draft", "F7: the label claims neither");
const brief = RESEARCH_REPORT_PREPARATION_BRIEF.join(" ");
assert.match(brief, /UNSOURCED RESEARCH DRAFT/);
assert.match(brief, /Do not cite sources/);
assert.match(brief, /any link or web address/);
assert.match(brief, /no source was searched or read/);
/* P6 scheduled acceptance: both briefs name a length budget, or a sourced draft runs into max_tokens and files nothing. */
for (const lines of [RESEARCH_REPORT_PREPARATION_BRIEF, SOURCED_RESEARCH_REPORT_PREPARATION_BRIEF]) {
  assert.match(lines.join(" "), /under about 450 words/, "F7: the brief states the length budget");
  /* P6 fix 2: the 2026-11-18 run was refused for an action claim in its prose; both briefs name every refused verb. */
  for (const verb of ["approved", "rejected", "authorized", "executed", "deployed", "deleted", "completed", "changed", "policy updated", "decision recorded"]) {
    assert.ok(lines.join(" ").includes(verb), `F8: the brief names the refused verb "${verb}"`);
  }
}
const capability = agentWorkCapability("prepare-research-report");
assert.deepEqual([...capability.input], ["your research question, in your words"], "F7: the question is the only input");
assert.ok(capability.cannot.some((line) => /search the web unless your organization authorized web search/.test(line) && /verified by Hebun/.test(line)), "F7: says when it may search, and that nothing is verified");
assert.equal(capability.sideEffect, "PREPARATION_ONLY");
assert.equal(capability.authorizationRequired, false);

/* ── F11 ── P6-4 (D9): the scheduled run acts as no person, re-checks before the model, and claims the day first. */
{
  const RUNNER = "src/features/standing-research-authority/scheduled-research.server.ts";
  const runner = read(RUNNER);
  /* Code only: the module's own comments explain that it is not a `TenantContext`. */
  assert.doesNotMatch(runner.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""), /TenantContext|asHumanTenantContext|withDecryptedSecret|resolveTenant\b/, "F11: no person, no human context, no credential opened by id");
  assert.deepEqual(naming(/createResearchReportFromScheduledResearch\(/), [RUNNER, "src/features/work-artifacts/write-work-artifacts.server.ts"].sort(), "F11: one caller of the scheduled writer");
  assert.deepEqual(naming(/recordScheduledResearchReportFiled\(/), [RUNNER, "src/features/governance-audit/research-report-audit.server.ts"].sort(), "F11: one caller of its filing row");
  const scan = runner.slice(runner.indexOf("export async function scanScheduledResearch"));
  assert.ok(scan.indexOf("switchOn(deps)") < scan.indexOf("resolveDbOrNull(deps)"), "F11: the kill switch is read before anything else");
  const run = runner.slice(runner.indexOf("async function runAsPrincipal"));
  const model = run.indexOf("(deps.generate ?? generateHebyModelAnswer)(");
  for (const step of ["switchOn(deps)", "readEffectiveWithin(db, tenantId)", 'eq(memberships.status, "active")', "resolveGovernanceAuthority({ tenantId, userId: principal.grantedByUserId }", "readTarget(tenant", "eligibleAgents(tenant", "readEffectiveAgentMandateForRuntime(tenantId", "resolveClaudeEnabled", "resolveCredential", "const sourcedDecision = await ask("]) {
    const at = run.indexOf(step);
    assert.ok(at > 0 && at < model, `F11: ${step} is asked before the model`);
  }
  assert.ok(runner.indexOf(".onConflictDoNothing()") < runner.indexOf("runAsPrincipal(principal"), "F11: the day is claimed before the run");
  assert.match(run, /const sourced = sourcedDecision\?\.disposition === "authorized" && sourcedDecision\.authorizedDataClasses\.includes\(DATA_USE\.webSearchDataClass\);/, "F11: sourced only under its own decision");
  assert.ok(run.includes("readEffectiveWithin(tx, tenantId)") && run.lastIndexOf("await inForceWithin(tx)") > run.indexOf("createResearchReportFromScheduledResearch(") && run.lastIndexOf("readEffectiveAgentMandateForRuntime(tenantId, principal.agentId, { getDb: () => tx })") > model, "F11: authorization and mandate re-read inside filing");
}

/* ── F12 ── P6 (2026-11-19): sourced research is not told "only the grounding context"; unsourced stays strict. */
{
  const sourcedSystem = systemInstructionsFor(WORK_ARTIFACT_PREPARATION_INTENT, SOURCED_RESEARCH_BRIEF);
  assert.ok(sourcedSystem.startsWith(HEBY_WEB_RESEARCH_SYSTEM_INSTRUCTIONS), "F12: sourced research opens with the web-research rule");
  assert.ok(!sourcedSystem.includes("using only the GROUNDING CONTEXT"), "F12: and not the grounding-only rule");
  assert.match(sourcedSystem, /use the web search tool before you write/, "F12: it is told to search");
  assert.ok(systemInstructionsFor(WORK_ARTIFACT_PREPARATION_INTENT, RESEARCH_BRIEF).startsWith(HEBY_MODEL_SYSTEM_INSTRUCTIONS), "F12: unsourced research stays grounding-only");
}

console.log("ra-prep-1/research-firewall: F1–F12 PASS");
