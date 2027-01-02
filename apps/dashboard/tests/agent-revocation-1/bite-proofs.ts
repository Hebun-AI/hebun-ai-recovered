/*
 * AGENT-REVOCATION-1 — every guarantee bites. Each proof removes one from source, runs the suite that proves
 * it, requires it to FAIL for the stated reason, and restores the file byte-for-byte.
 *
 * Mutates src while it runs: never run it in parallel with other suites against the same tree. An optional
 * argument is a label pattern, so that isolated copies of the tree can share the work.
 */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const F = "src/features";
const GRANT = "tests/agent-task-grant-1/grant-egress-postgres.ts";
/* T2A-RESUME-1: a withdrawal while the draft is written is now refused before the check, so the last question is measured where it also uses up the kept draft. */
const PACKAGE = "tests/agent-work-package-1/package-postgres.ts";
const WEEKLY = "tests/p5-5-scheduled-agent-task/scheduled-agent-task-postgres.ts";
const DAILY = "tests/p6-4-scheduled-research/scheduled-research-postgres.ts";
const RESEARCH = "tests/ra-prep-1/research-preparation-postgres.ts";
const PROPOSAL = "tests/agent-proposal-1/origination-postgres.ts";
const IMAGE = "tests/media1-asset-authority/authority-postgres.ts";
const VIDEO = "tests/mv4-async-generation/lifecycle-postgres.ts";
const FILM = "tests/mv7-generated-video/admission-postgres.ts";
const PATHS = "tests/agent-revocation-1/execution-paths.ts";
const TRANSITION = `${F}/agent-identity/suspend-durable-agent-identity.server.ts`;
const MANDATE = `${F}/agent-mandate/establish-agent-mandate.server.ts`;
const SUSPENSION = "tests/l2b-agent-suspension/suspension-postgres.ts";
const LIVENESS = `${F}/agent-identity/read-durable-agent-identity.server.ts`;
const WRITER = `${F}/work-artifacts/write-work-artifacts.server.ts`;
const PREPARE = `${F}/work-artifacts/prepare-work-artifact.server.ts`;
const GENERATION = `${F}/heby-model/heby-model-generation.server.ts`;
const PRIOR = `${F}/agent-identity/agent-prior-authority.server.ts`;

const read = (p: string): string => readFileSync(path.join(ROOT, p), "utf8");

function proof(label: string, file: string, swaps: ReadonlyArray<readonly [string, string]>, expected: string, suite: string): void {
  if (only && !only.test(label)) return;
  const original = read(file);
  let mutated = original;
  for (const [from, to] of swaps) {
    const next = mutated.replace(from, () => to);
    assert.notEqual(next, mutated, `${label}: the mutation did not APPLY to ${file} (${from.slice(0, 50)})`);
    mutated = next;
  }
  try {
    writeFileSync(path.join(ROOT, file), mutated, "utf8");
    const r = spawnSync(process.execPath, ["--import", "tsx", suite], { cwd: ROOT, encoding: "utf8", timeout: 600_000, maxBuffer: 32 * 1024 * 1024 });
    const output = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    assert.notEqual(r.status, 0, `${label}: the suite PASSED with the guarantee removed`);
    assert.ok(output.includes(expected), `${label}: failed, but not for the stated reason. Expected "${expected}". Output:\n${output.slice(0, 4000)}`);
  } finally {
    writeFileSync(path.join(ROOT, file), original, "utf8");
  }
  assert.equal(read(file), original, `${label}: ${file} was not restored byte-for-byte`);
  console.log(`bites: ${label}`);
}

proof(
  "R1 a return ignores task permissions",
  TRANSITION,
  [[`if (await hasOpenTaskPermissionWithin(txDb, tenant.tenantId, row.id))`, `if (false)`]],
  "14: an agent does not come back to a permission given before",
  GRANT,
);
proof(
  "R2 a return ignores standing work",
  TRANSITION,
  [[`if (await hasStandingWorkWithin(txDb, tenant.tenantId, row.id))`, `if (false)`]],
  "W9: the agent does not come back to its weekly task",
  WEEKLY,
);
proof(
  "R3 a return ignores standing research",
  PRIOR,
  [[`(select agent_id, state::text as state from standing_research_authorizations\n            where tenant_id = \${tenantId}`, `(select agent_id, state::text as state from standing_research_authorizations\n            where false and tenant_id = \${tenantId}`]],
  "S10: the agent does not come back to its standing research",
  DAILY,
);
proof(
  "R4 an agent out of service is given a permission",
  `${F}/agent-task-grant/agent-task-grant.server.ts`,
  [[`if (nextState === "active" && (await`, `if (false && (await`]],
  "14 a permission for a suspended agent",
  GRANT,
);
proof(
  "R5 an agent out of service is given a weekly task",
  `${F}/standing-agent-task/standing-agent-task.server.ts`,
  [[`if (scope && (await readDurable`, `if (false && scope && (await readDurable`]],
  "W9: nor is it given one while suspended",
  WEEKLY,
);
proof(
  "R6 an agent out of service is given standing research",
  `${F}/standing-research-authority/standing-research.server.ts`,
  [[`if (scope && (await readDurable`, `if (false && scope && (await readDurable`]],
  "S10: nor beside a suspension that is committing",
  DAILY,
);
proof(
  "R7 the call does not ask about the agent",
  GENERATION,
  [[`        if (\n          actingAgentId &&\n`, `        if (\n          false && actingAgentId &&\n`]],
  "W9: suspended just before the call, nothing is sent",
  WEEKLY,
);
proof(
  "R8 a late draft of a suspended agent is filed",
  WRITER,
  [[`    author.actorType === "human" ||\n`, `    author.actorType === "human" || true ||\n`]],
  "W9: suspended while the model wrote, nothing is filed",
  WEEKLY,
);
proof(
  "R9 a late draft survives a suspension and a return",
  LIVENESS,
  [[`if (sinceVersion !== undefined && row.version !== sinceVersion) return "not-in-service";`, ``]],
  "W9: a reply asked for before the suspension is not filed after it",
  WEEKLY,
);
proof(
  "R10 a withdrawn permission still files",
  PREPARE,
  [[`else if (grantedTask && !(await grantStillStandsWithin(tx, tenant.tenantId, grantedTask.ref)))`, `else if (false)`]],
  "13: what was already sent is answered, and files nothing",
  GRANT,
);
proof(
  "R11 a withdrawn mandate still files",
  PREPARE,
  [[`if (now.status !== "known" || now.mandate?.mandateId !== mandate?.mandateId || refuseOutsideAgentWorkCapability(PREPARATION_CAPABILITY, now, workScope)) withdrawn`, `if (now === null) withdrawn`]],
  "14 mandate withdrawn meanwhile",
  GRANT,
);
proof(
  "R12 the condition is not asked where the draft is written",
  WRITER,
  [[`filingCondition && ((tx) => filingCondition(tx))`, `undefined`]],
  "4b: a filed draft is kept nowhere any more",
  PACKAGE,
);
proof(
  "R13 a research call forgets its agent",
  `${F}/agent-work/assign-research-report.server.ts`,
  [[`        actingAgent: { ...authorship.authorship, mandateId: mandateRevision.mandateId },\n`, ``]],
  "AGENT_NOT_IN_SERVICE",
  RESEARCH,
);
proof(
  "R14 a late proposal is filed",
  `${F}/action-authorization/record-action-request.server.ts`,
  [[`      proposer.actorType === "agent" &&\n`, `      false && proposer.actorType === "agent" &&\n`]],
  "agent-not-in-service",
  PROPOSAL,
);
proof(
  "R15 a late image is admitted",
  `${F}/media-assets/request-media-generation.server.ts`,
  [[`if (agentLeft) throw new Error("The agent this request names is not in service.");\n      await tx.insert(mediaAssets)`, `await tx.insert(mediaAssets)`]],
  "a late image is not admitted",
  IMAGE,
);
proof(
  "R16 a queued video is sent for a suspended agent",
  `${F}/media-assets/async-generation-lifecycle.server.ts`,
  [[`if (!(await mediaAttemptStillServedWithin(tx, tenantId, row.agentId, invocationId))) return "agent-not-in-service" as const;`, ``]],
  "a suspended agent's queued video is not sent",
  VIDEO,
);
proof(
  "R17 a video is admitted for a suspended agent",
  `${F}/media-assets/admit-generated-video.server.ts`,
  [[`if (!(await agentServes(tx as unknown as ControlPlaneDatabase))) throw new AgentLeftService();`, ``]],
  "suspended while the video is fetched",
  FILM,
);
proof(
  "R18 running work starves the person who stops it",
  TRANSITION,
  [[`{ getDb: () => tx as unknown as ControlPlaneDatabase }`, `{ getDb: deps.getDb }`]],
  "running work cannot starve the person who stops it",
  PATHS,
);
proof(
  "R19 the question no longer holds the agent",
  LIVENESS,
  [[`.for("share")`, ``]],
  "the question holds the agent's row",
  PATHS,
);

proof(
  "R20 a suspended agent cannot lose its mandate",
  MANDATE,
  [[`!isAgentInService(row) && !(withdrawing && agentServiceStatus(row) === "suspended")`, `!isAgentInService(row)`]],
  "agent-retired",
  GRANT,
);
proof(
  "R21 a suspended agent is given a mandate",
  MANDATE,
  [[`!(withdrawing && agentServiceStatus(row) === "suspended")`, `agentServiceStatus(row) !== "suspended"`]],
  "14: a suspended agent is given no mandate",
  GRANT,
);
proof(
  "R22 a mandate change does not wait for running work",
  MANDATE,
  [[`.for("no key update")`, ``]],
  "a mandate change holds the agent's row",
  PATHS,
);
proof(
  "R23 a proposal outlives the mandate it was worked out under",
  `${F}/action-authorization/record-action-request.server.ts`,
  [[`payload, proposer.mandateId);\n      if (ceiling) return refused(ceiling);`, `payload, proposer.mandateId);`], [`read.mandate.mandateId !== underMandateId`, `false`]],
  "an answer written under an ended mandate becomes no proposal",
  PROPOSAL,
);
proof(
  "R24 a model is asked for an agent with no mandate",
  `${F}/agent-origination/originate-action.server.ts`,
  [[`if (bound.status === "refused") return refused("proposal-refused", bound.reason);\n  const proposer: AgentProposer = bound.proposer;`, `const proposer: AgentProposer = bound.status === "bound" ? bound.proposer : proposerResult.proposer;`]],
  "an ended mandate asks the model nothing",
  PROPOSAL,
);
proof(
  "R25 a call is sent under an ended mandate",
  GENERATION,
  [[`(actingAgent?.mandateId !== undefined &&`, `(false && actingAgent?.mandateId !== undefined &&`]],
  "R7b: a mandate ended just before the call",
  RESEARCH,
);
proof(
  "R26 agent work leaves for nobody",
  GENERATION,
  [[`if (agentsWork && !actingAgentId) return`, `if (false && agentsWork && !actingAgentId) return`]],
  "for no named agent sends nothing",
  GRANT,
);
for (const [label, expected, suite] of [
  ["R27 an older video request is sent after a return", "the older request is still not sent", VIDEO],
  ["R28 an older video is filed after a return", "is not filed after the return", FILM],
] as const) {
  proof(label, PRIOR, [[`!(await found(\n      tx,\n      sql\`select 1 from media_generation_invocations`, `(await found(tx, sql\`select 1\`)) && !(false && await found(\n      tx,\n      sql\`select 1 from media_generation_invocations`]], expected, suite);
}
proof(
  "R29 a machine permits a proposal from before the suspension",
  `${F}/standing-mutation-authority/issue-permit-under-standing-authorization.server.ts`,
  [[`if (stopped) throw new IssuanceAbort("agent-not-in-service");`, ``]],
  "an envelope given after the return does not reach back",
  SUSPENSION,
);
proof(
  "R30 such proposals fill the scan",
  `${F}/action-authorization/read-standing-issuable-requests.server.ts`,
  [[`not(agentStoppedSince(hebyActionRequests.tenantId, hebyActionRequests.proposedByActorId, hebyActionRequests.createdAt)),`, ``]],
  "it does not take a place in the scan",
  SUSPENSION,
);
proof(
  "R31 a stopped agent's image is published",
  `${F}/provider-instagram/instagram-publish-transport.server.ts`,
  [[`if (deps.stillPermitted &&`, `if (false && deps.stillPermitted &&`]],
  "a stopped agent's image is not published",
  "tests/publish-0/transport-boundary.ts",
);
proof(
  "R32 a stopped agent's source image is uploaded",
  `${F}/media-assets/async-generation-lifecycle.server.ts`,
  [[`if (!served) return {`, `if (false && !served) return {`]],
  "a stopped agent's source image is not uploaded",
  "tests/image-to-video/lifecycle-postgres.ts",
);

proof(
  "R33 a machine permits a proposal from an earlier mandate",
  `${F}/standing-mutation-authority/issue-permit-under-standing-authorization.server.ts`,
  [[`if (outlived) throw new IssuanceAbort("action-outside-agent-mandate");`, ``]],
  "a new mandate does not reach back either",
  SUSPENSION,
);
proof(
  "R34 a publish outlives a stop and a return",
  `${F}/action-execution/execute-authorized-action.server.ts`,
  [[`request.id, deps)) === mark;`, `request.id, deps)) !== null;`]],
  "an agent stopped and back while Meta prepares its image",
  "tests/publish-0/execution-postgres.ts",
);
proof(
  "R35 a video upload outlives a stop and a return",
  `${F}/action-execution/execute-authorized-action.server.ts`,
  [[`if ((await proposingAgentMark(db, tenantId, request.id, deps)) !== mark) return`, `if (false) return`]],
  "an agent stopped and back before the bytes leave uploads nothing",
  "tests/youtube-write-2/execution-postgres.ts",
);
proof(
  "R36 a restored mandate revives an older permit",
  `${F}/action-authorization/consume-action-permit.server.ts`,
  [[`(await permitOutlivedItsAgentWithin(tx as unknown as ControlPlaneDatabase, caller.tenantId, request.id))`, `false`]],
  "a mandate given again does not revive an older permit",
  "tests/wf4-continuing-authority/continuing-authority-postgres.ts",
);
proof(
  "R37 a change between the spend and the call is missed",
  `${F}/action-execution/execute-authorized-action.server.ts`,
  [[`if (await permitOutlivedItsAgentWithin(db, tenantId, actionRequestId)) return null;`, ``]],
  "after the spend sends nothing",
  "tests/l2b-agent-suspension/dispatch-liveness-postgres.ts",
);
proof(
  "R38 the delivery scan offers dead permits",
  `${F}/action-authorization/read-machine-deliverable-permits.server.ts`,
  [[`not(agentMandateChangedSince(actionPermits.tenantId, hebyActionRequests.proposedByActorId, actionPermits.issuedAt)),`, ``]],
  "the delivery scan does not offer a permit that outlived its mandate",
  "tests/wf4-continuing-authority/continuing-authority-postgres.ts",
);

proof(
  "R39 a data-use change while the call waits is missed",
  GENERATION,
  [[`if (!sameDisclosureDecision(decision, await authorize(declaration, operatorEnabled, modelId, accountRef, { getDb: () => db })))`, `if (false)`]],
  "withdrawn while the call waited",
  "tests/external-ai-data-use-b2/egress-postgres.ts",
);
proof(
  "R40 a weekly task withdrawn while its call waits is missed",
  GENERATION,
  [[`if (deps.stillAuthorized && !(await deps.stillAuthorized(db)))`, `if (false)`]],
  "W10: a schedule withdrawn while its call waited sends nothing",
  WEEKLY,
);
proof(
  "R41 daily research does not say when it is withdrawn",
  `${F}/standing-research-authority/scheduled-research.server.ts`,
  [[`withdrawn = !(await inForceWithin(tx));`, ``]],
  "S11: research withdrawn while its call waited sends nothing",
  DAILY,
);
proof(
  "R42 an admission waits for its lock without end",
  `${F}/ai-dispatch-cap/ai-dispatch-safety-cap.server.ts`,
  [["await handle.execute(sql.raw(`set local lock_timeout = ${ADMISSION_LOCK_WAIT_MS}`));", ``]],
  "a lock nobody gives up",
  "tests/ap3-dispatch-safety-cap/cap-postgres.ts",
);

console.log("agent-revocation-1/bite-proofs: PASS");
