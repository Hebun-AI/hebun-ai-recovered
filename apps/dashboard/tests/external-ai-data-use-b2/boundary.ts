/*
 * EXTERNAL-AI-DATA-USE-B2 — where the boundary sits, and what the Heby answer path declares.
 *
 * THE SUCCESS CONDITION THIS FILE PROVES:
 *   "Exactly one file in src reaches the Anthropic host, and the transport it builds carries the
 *    egress mark the generator gates on. Every runtime caller of the generator declares its
 *    disclosure, origination as its own purpose. Driving the REAL answer flow over the REAL live
 *    transport, Heby declares assistance and only the classes the model actually sees; a refusal
 *    leaves fetch uncalled and the human with the deterministic answer; and grounding outside the
 *    three classes is withheld from the model while the human-facing evidence keeps it."
 *
 * The gate itself is stood in here (it is proven against a real database in egress-postgres.ts):
 * this file is about the declaration and the seam. No database, no provider, no credential.
 */
import { admittedDispatch } from "../helpers/authorized-disclosure";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { answerHebyModelRequest, HEBY_MODEL_SYSTEM_INSTRUCTIONS } from "../../src/features/heby-answer/model-answer.server";
import { hebunInstruction } from "../../src/features/heby-runtime/instruction-channel";
import { generateHebyModelAnswer } from "../../src/features/heby-model";
import { createLiveClaudeTransport, type FetchLike } from "../../src/features/heby-model-live/claude-http-transport.server";
import { createLiveSpendBudget } from "../../src/features/heby-model-live/live-spend-budget.server";
import type { ExternalAiDisclosureDeclaration } from "../../src/features/external-ai-data-use/authorize-external-ai-disclosure.server";
import type { DisclosureDecision } from "../../src/features/external-ai-data-use/compose-external-ai-disclosure";
import type { SourceResolution } from "../../src/features/heby-runtime";
import type { TenantContext } from "../../src/features/auth/tenant/tenant-context";

const ROOT = path.resolve(__dirname, "../..");
const read = (rel: string) => readFileSync(path.join(ROOT, rel), "utf8");
const codeOf = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
function walk(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir)).flatMap((name) => {
    const rel = path.join(dir, name);
    if (name === "node_modules") return [];
    return statSync(path.join(ROOT, rel)).isDirectory() ? walk(rel) : /\.(ts|tsx)$/.test(name) ? [rel] : [];
  });
}
const SRC = walk("src");

/* ── 1. ONE FILE REACHES ANTHROPIC, AND ITS TRANSPORT IS MARKED. ──────────────────────────────── */
const TRANSPORT = "src/features/heby-model-live/claude-http-transport.server.ts";
assert.deepEqual(
  SRC.filter((f) => /api\.anthropic\.com/.test(codeOf(read(f)))).sort(),
  /*
   * P5 BYOK (design gate B5) adds the key verifier: one `GET /v1/models?limit=1` carrying only the
   * customer's key, no tenant content and no prompt, response body never read. Nothing crosses that
   * a data-use cell governs, so it is named here rather than routed through the generator gate.
   */
  [TRANSPORT, "src/features/provider-anthropic/verify-anthropic-key.server.ts"].sort(),
  "the live transport and the BYOK key verifier are the only code that names the Anthropic host",
);
assert.match(codeOf(read(TRANSPORT)), /\[ANTHROPIC_MESSAGES_EGRESS\]: true,\s*async send\(/, "the transport it builds carries the egress mark");

/* ── 2. THE GENERATOR GATES BEFORE IT BUILDS THE CLIENT. ──────────────────────────────────────── */
const GENERATOR = codeOf(read("src/features/heby-model/heby-model-generation.server.ts"));
const gateAt = GENERATOR.indexOf("if (isAnthropicMessagesEgress(deps.transport))");
assert.ok(gateAt > 0 && gateAt < GENERATOR.indexOf("createClaudeModelClient({"), "the gate runs before the client exists");
/* APF-5: a refusal is recorded best-effort and still refused; an authorized decision must be recorded before the client exists. */
assert.match(GENERATOR, /if \(decision\?\.disposition !== "authorized" \|\| !evidence\) \{\s*if \(evidence\) await record\(evidence\)\.catch\(\(\) => false\);\s*return unavailable\("DATA_USE_NOT_AUTHORIZED"\);/);
/* AP-3 — the authorized evidence is written inside the dispatch-cap admission; an unrecorded one still is not sent. */
assert.match(GENERATOR, /if \(!\(await record\(charged, \{ getDb: \(\) => db \}\)\.catch\(\(\) => false\)\)\) \{\s*throw new Error\(/);
assert.match(GENERATOR, /if \(admission\.reason === "process-budget-exhausted" \|\| budgetRefused\) throw liveBudgetExhaustedError\(\);\s*if \(grantRefused\) return unavailable\("TASK_GRANT_EXHAUSTED"\);\s*return unavailable\("DATA_USE_NOT_AUTHORIZED"\);/);

/* ── 3. EVERY RUNTIME CALLER DECLARES; ORIGINATION IS ITS OWN PURPOSE. ────────────────────────── */
const callers = SRC.filter((f) => /\(deps\.generate \?\? generateHebyModelAnswer\)|generate: deps\.generate \?\? generateHebyModelAnswer/.test(read(f))).sort();
/* CONTROLLED AGENT REASONING · PHASE 4 — the AI planning runtime is a third caller, under its own purpose. */
/* WORK-UPDATE V1 — a fourth caller: the declared-state origination, under agent-origination, conversation only. */
assert.deepEqual(callers, ["src/features/agent-origination/originate-action.server.ts", "src/features/agent-origination/originate-work-state.server.ts", "src/features/heby-answer/model-answer.server.ts", "src/features/heby-commands/ai-operational-plan.server.ts", /* HEBY-COORDINATOR-1 — the plan proposal: assistance, conversation only (below). */ "src/features/heby-coordination/coordination-plan.server.ts", /* P6-4 (D9) — the scheduled research run, a fifth caller, under research, declaring its classes (below). */ /* P5-5 — the scheduled agent task, the same seam and ceiling. */ "src/features/standing-agent-task/scheduled-agent-task.server.ts", "src/features/standing-research-authority/scheduled-research.server.ts"]);
const workStateOrigination = codeOf(read("src/features/agent-origination/originate-work-state.server.ts"));
assert.match(workStateOrigination, /disclosure: \{\s*tenantId: tenant\.tenantId,\s*actorUserId: tenant\.userId,\s*purpose: "agent-origination",\s*dataClasses: WORK_STATE_ORIGINATION_DATA_CLASSES,/, "the work-state origination declares agent-origination with its fixed classes");
const coordination = codeOf(read("src/features/heby-coordination/coordination-plan.server.ts"));
assert.match(coordination, /userPrompt: goal, evidence: \[\],[^\n]*\n\s*\{ env, transport, disclosure: \{ tenantId: tenant\.tenantId, actorUserId: tenant\.userId, purpose: "assistance", dataClasses: \["conversation"\] \} \}/, "the plan proposal sends the person's goal as conversation, with no evidence");
const aiPlan = codeOf(read("src/features/heby-commands/ai-operational-plan.server.ts"));
assert.match(aiPlan, /\{ env, transport, disclosure: declaration \}/, "the AI planning runtime always passes its declaration to the generator");
assert.match(aiPlan, /export const WORK_PLANNING_PURPOSE = "work-planning";/);
assert.match(aiPlan, /purpose, dataClasses: \["operational-record"\]/, "work-planning × operational-record, never assistance");
assert.ok(!/purpose: "assistance"/.test(aiPlan), "the AI planning runtime never declares assistance");
const origination = codeOf(read("src/features/agent-origination/originate-action.server.ts"));
assert.match(origination, /disclosure: \{\s*tenantId: tenant\.tenantId,\s*actorUserId: tenant\.userId,\s*purpose: "agent-origination",/, "origination declares agent-origination, never assistance");
/* RA-PREP-1 — assistance unless a server seam declared its capability's purpose; the option admits research only. */
assert.match(codeOf(read("src/features/heby-answer/model-answer.server.ts")), /purpose: options\.dataUsePurpose \?\? "assistance",/);
assert.match(codeOf(read("src/features/heby-answer/model-answer.server.ts")), /readonly dataUsePurpose\?: "research";/);
assert.match(
  codeOf(read("src/features/work-artifacts/prepare-work-artifact.server.ts")),
  /const briefClasses: readonly DataClass\[\] = input\.observationSupplement \? \["work-artifact", "provider-observation"\] : \["work-artifact"\];/,
  "a preparation carrying a platform observation declares it",
);
/* P5-2: an author's role is its mandate purpose, declared as `agent-mandate` whenever it travels. */
assert.match(codeOf(read("src/features/work-artifacts/prepare-work-artifact.server.ts")), /preparationBriefDataClasses: agentRole \? \[\.\.\.briefClasses, "agent-mandate"\] : briefClasses,/, "a preparation carrying the agent's role declares it");
/* The relevance judge sends through a transport directly; it must stay unwired until it routes here. */
assert.deepEqual(
  SRC.filter((f) => !f.startsWith("src/features/relevance-judge/") && !f.startsWith("src/features/knowledge-retrieval/") && /relevance-judge/.test(codeOf(read(f)))),
  [],
  "the relevance judge is not reachable from runtime",
);

/* ── 4. THE REAL ANSWER FLOW, OVER THE REAL LIVE TRANSPORT. ───────────────────────────────────── */
const TENANT = { tenantId: "11111111-1111-4111-8111-111111111111", userId: "22222222-2222-4222-8222-222222222222" } as unknown as TenantContext;
const ENV = {
  HEBUN_MODEL_CONNECTIVITY_ENABLED: "true",
  HEBUN_MODEL_PROVIDER: "claude",
  HEBUN_MODEL_ID: "claude-test-model",
  HEBUN_MODEL_CREDENTIAL: "sk-fake",
  HEBUN_MODEL_MAX_OUTPUT_TOKENS: "100",
};
const OK = { id: "msg_b2", model: "claude-test-model", content: [{ type: "text", text: "Answer." }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } };
const decision = (disposition: DisclosureDecision["disposition"]): DisclosureDecision => ({
  disposition,
  authorizationId: disposition === "authorized" ? "a" : null,
  attestationId: disposition === "authorized" ? "b" : null,
  authorizationRevision: disposition === "authorized" ? 1 : null,
  attestationRevision: disposition === "authorized" ? 1 : null,
  authorizedDataClasses: [],
  components: { platform: "allowed", attestation: "active", tenant: "active", change: null, operator: "enabled", provider: "available" },
});
const resolved = (sourceClass: string, label: string): SourceResolution =>
  ({ sourceClass, state: "resolved", provenance: `${sourceClass} authority`, items: [{ recordRef: `${sourceClass}/x`, label, detail: `${label} detail`, lifecycle: "settled" }] }) as unknown as SourceResolution;

async function run(
  disposition: DisclosureDecision["disposition"],
  options: Parameters<typeof answerHebyModelRequest>[2] = {},
): Promise<{ fetched: number; declared: ExternalAiDisclosureDeclaration | null | undefined; prompt: string; response: string; evidence: unknown[] }> {
  let fetched = 0;
  let body = "";
  const fetchImpl: FetchLike = async (_url, init) => {
    fetched += 1;
    body = String(init.body);
    return { ok: true, status: 200, json: async () => OK };
  };
  let declared: ExternalAiDisclosureDeclaration | null | undefined;
  const evidence: unknown[] = [];
  const result = await answerHebyModelRequest(
    { prompt: "Who works where, and what do we know about refunds?", route: "/heby" },
    {
      resolveTenant: async () => TENANT,
      readOverview: () => undefined,
      getConversationRepo: () => null,
      resolveDirectorEnabled: async () => true,
      env: ENV,
      selectTransport: () => ({
        transport: createLiveClaudeTransport({ apiKey: "sk-fake", spendBudget: createLiveSpendBudget(9), fetchImpl }),
        transportProvenance: "live",
      }),
      resolvePeople: async () => resolved("people", "Ayşe Yılmaz"),
      resolveOrganization: async () => resolved("organization", "Acme Rugs"),
      generate: (request, deps) =>
        generateHebyModelAnswer(request, {
          ...deps,
          resolveOperatorEnabled: async () => true,
          authorizeDisclosure: async (d) => {
            declared = d;
            return decision(disposition);
          },
          recordDisclosure: async (e) => {
            evidence.push(e);
            return true;
          },
          admitDispatch: admittedDispatch,
        }),
    },
    options,
  );
  return { fetched, declared, prompt: body, response: JSON.stringify(result), evidence };
}

async function main(): Promise<void> {
  /* Authorized: assistance, conversation + only what the model sees; people and organization withheld. */
  {
    const r = await run("authorized");
    assert.equal(r.fetched, 1, "an authorized answer reaches the network seam once");
    assert.equal(r.declared?.tenantId, TENANT.tenantId, "the tenant is the authenticated one");
    assert.equal(r.declared?.purpose, "assistance");
    assert.ok(r.declared!.dataClasses.includes("conversation"));
    for (const c of r.declared!.dataClasses) assert.ok(["conversation", "knowledge", "work-artifact"].includes(c), `declared ${c}`);
    assert.match(r.prompt, /\[people\] withheld — not disclosed to the external model/);
    assert.match(r.prompt, /\[organization\] withheld — not disclosed to the external model/);
    assert.ok(!/Ayşe Yılmaz|Acme Rugs/.test(r.prompt), "nothing withheld reaches the wire");
    assert.match(r.response, /Ayşe Yılmaz/, "the human-facing evidence still carries it");
    /* APF-5 — one evidence record; it names the decision, never the content. */
    assert.equal(r.evidence.length, 1, "exactly one decision record");
    const recorded = JSON.stringify(r.evidence[0]);
    for (const leak of ["Ayşe", "Acme", "refunds", "Who works where", "sk-fake", "withheld"]) {
      assert.ok(!recorded.includes(leak), `the decision record carries no ${leak}`);
    }
  }

  /* Every refusal: no fetch, the human gets the deterministic answer and is told why. */
  for (const disposition of [
    "tenant-not-authorized",
    "tenant-withdrawn",
    "platform-denied",
    "platform-unknown",
    "authorization-stale",
    "operator-paused",
    "unavailable",
  ] as const) {
    const r = await run(disposition);
    assert.equal(r.fetched, 0, `${disposition}: refused before the network seam`);
    assert.match(r.response, /DATA_USE_NOT_AUTHORIZED/, `${disposition}: the deterministic answer says why`);
    assert.match(r.response, /Ayşe Yılmaz/, `${disposition}: the human still gets the deterministic answer`);
  }

  /* A preparation brief that did not declare its classes is undeclared — the gate sees null. */
  {
    const r = await run("authorized", { intent: "PREPARE_RECOMMENDATION", preparationBrief: { instruction: hebunInstruction("Write the draft."), material: [] } });
    assert.equal(r.declared, null, "an undeclared brief reaches the gate as no declaration");
    const real = await generateHebyModelAnswer(
      /* SCI-1: a minted instruction, so this exercises the disclosure gate rather than the channel check. */
      { correlationId: "c", tenantId: TENANT.tenantId, systemInstructions: HEBY_MODEL_SYSTEM_INSTRUCTIONS, userPrompt: "p", evidence: [], modelId: "", maxOutputTokens: 0 },
      {
        env: ENV,
        transport: createLiveClaudeTransport({
          apiKey: "sk-fake",
          spendBudget: createLiveSpendBudget(9),
          fetchImpl: async () => {
            throw new Error("must not be called");
          },
        }),
        resolveOperatorEnabled: async () => true,
      },
    );
    assert.deepEqual(
      real.status === "unavailable" ? real.state : real.status,
      "DATA_USE_NOT_AUTHORIZED",
      "with the REAL gate, no declaration is refused before fetch",
    );
  }

  /* P6-4 — the scheduled run declares the research purpose and the capability's classes, web-search only when sourced. */
  {
    const scheduled = codeOf(read("src/features/standing-research-authority/scheduled-research.server.ts"));
    assert.match(scheduled, /disclosure: \{\s*tenantId,\s*actorUserId: principal\.grantedByUserId,\s*purpose: DATA_USE\.purpose,\s*actingAgent: \{ \.\.\.authorship\.authorship, mandateId: mandateRevision\.mandateId \},\s*dataClasses: sourced \? \[\.\.\.DATA_USE\.dataClasses, DATA_USE\.webSearchDataClass\] : \[\.\.\.DATA_USE\.dataClasses\],/, "the scheduled run declares research, the acting agent with the mandate it began under (AGENT-REVOCATION-1) and its classes");
  }
  console.log("PASS external-ai-data-use-b2 boundary");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
