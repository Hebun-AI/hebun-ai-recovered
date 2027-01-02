/*
 * AGENT-REVOCATION-1 — the known agent execution paths, and the standard each must meet
 * (docs/architecture-backlog/24-hebun-self-evolution-system.md, "Execution authority standard").
 *
 * A new file that resolves an agent to work for, calls a model, or files under an agent's name fails here
 * until someone decides how it meets the standard and names it. The behavior itself is proven over a real
 * database by the suites in bite-proofs.ts; this file only keeps the list honest.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const read = (file: string): string => readFileSync(path.join(process.cwd(), file), "utf8");
const codeOf = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const walk = (dir: string): string[] =>
  readdirSync(path.join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : [],
  );
const source = new Map(walk("src").map((file) => [file.replace("src/features/", ""), codeOf(read(file))]));
const having = (re: RegExp): string[] => [...source].filter(([, code]) => re.test(code)).map(([file]) => file).sort();
const F = (names: string): string[] => names.trim().split(/\s+/).sort();

/* ── 1. WHO CALLS A MODEL, AND WHO DOES IT FOR AN AGENT ── */
const callers = having(/\b(generateHebyModelAnswer|answerHebyModelRequest)\b/);
const FOR_AN_AGENT = F(`
  agent-origination/originate-action.server.ts
  agent-origination/originate-work-state.server.ts
  agent-work/assign-research-report.server.ts
  heby-answer/model-answer.server.ts
  standing-agent-task/scheduled-agent-task.server.ts
  standing-research-authority/scheduled-research.server.ts
  work-artifacts/prepare-work-artifact.server.ts`);
/* A person's own request: no agent is named, so there is none to be out of service. */
const FOR_A_PERSON = F(`
  heby-commands/ai-operational-plan.server.ts
  heby-coordination/coordination-plan.server.ts
  src/app/(dashboard)/heby/actions.ts`);
const PLUMBING = /^(heby-model|heby-answer)\/index\.ts$|^heby-model\/heby-model-generation\.server\.ts$/;
assert.deepEqual(callers.filter((f) => !PLUMBING.test(f)), [...FOR_AN_AGENT, ...FOR_A_PERSON].sort(), "every caller of a model is a known path");
for (const file of FOR_AN_AGENT) assert.match(source.get(file)!, /\bactingAgent(: |\?|\})/, `${file} names the agent it calls the model for`);
/* And whoever forgets is refused at the one gate every model call passes. */
assert.match(source.get("heby-model/heby-model-generation.server.ts")!, /if \(agentsWork && !actingAgentId\) return unavailable\("AGENT_NOT_IN_SERVICE"\)/, "agent work for no named agent is refused");

/* ── 2. WHO ASKS, UNDER LOCK, WHETHER THE AGENT IS IN SERVICE ── */
const ASKS = F(`
  action-authorization/consume-action-permit.server.ts
  action-authorization/decide-action-request.server.ts
  action-authorization/record-action-request.server.ts
  agent-task-grant/agent-task-grant.server.ts
  heby-model/heby-model-generation.server.ts
  media-assets/async-generation-lifecycle.server.ts
  media-assets/request-media-generation.server.ts
  standing-agent-task/standing-agent-task.server.ts
  standing-mutation-authority/authorize-standing-mutation.server.ts
  standing-mutation-authority/issue-permit-under-standing-authorization.server.ts
  standing-research-authority/standing-research.server.ts
  work-artifacts/prepare-work-artifact.server.ts
  work-artifacts/write-work-artifacts.server.ts`); /* T2A-RESUME-1: an unanswered check asks too, so a draft of an agent that left is deleted and the person is told why. */
assert.deepEqual(
  having(/\breadDurableAgentLivenessForShareWithin\(/).filter((f) => f !== "agent-identity/read-durable-agent-identity.server.ts"),
  [...ASKS, "agent-identity/agent-prior-authority.server.ts"].sort(),
  "every writer and dispatcher that asks still asks",
);
assert.match(source.get("agent-identity/read-durable-agent-identity.server.ts")!, /\.for\("share"\)/, "the question holds the agent's row");
assert.match(source.get("agent-mandate/establish-agent-mandate.server.ts")!, /\.for\("no key update"\)/, "a mandate change holds the agent's row, so it and running work are one after the other");

assert.deepEqual(
  having(/\bmediaAttemptStillServedWithin\(/),
  F("agent-identity/agent-prior-authority.server.ts media-assets/admit-generated-video.server.ts media-assets/async-generation-lifecycle.server.ts"),
  "a recorded media attempt is asked about where it is sent and where it is filed",
);
assert.deepEqual(
  having(/\bagentStoppedSince\(/),
  F("action-authorization/read-machine-deliverable-permits.server.ts action-authorization/read-standing-issuable-requests.server.ts agent-identity/agent-prior-authority.server.ts standing-mutation-authority/issue-permit-under-standing-authorization.server.ts"),
  "no machine permits a proposal from before a suspension",
);

assert.deepEqual(
  having(/\bagentMandateChangedSince\(/),
  F("action-authorization/read-machine-deliverable-permits.server.ts action-authorization/read-standing-issuable-requests.server.ts agent-identity/agent-prior-authority.server.ts standing-mutation-authority/issue-permit-under-standing-authorization.server.ts"),
  "nor one from before a mandate change",
);
assert.deepEqual(
  having(/\bpermitOutlivedItsAgentWithin\(/),
  F("action-authorization/consume-action-permit.server.ts action-execution/execute-authorized-action.server.ts agent-identity/agent-prior-authority.server.ts"),
  "a permit is asked about where it is spent and again before a provider is called",
);
assert.match(source.get("action-execution/execute-authorized-action.server.ts")!, /!== mark\) return[^\n]*"agent-left"/, "the last check before a video upload compares the mark");
for (const file of ["agent-work/assign-research-report.server.ts", "standing-research-authority/scheduled-research.server.ts", "standing-agent-task/scheduled-agent-task.server.ts", "work-artifacts/prepare-work-artifact.server.ts"])
  assert.match(source.get(file)!, /actingAgent: \{ \.\.\.authorship\.authorship, mandateId: /, `${file} names the mandate its call is made under`);

/* ── 2b. WHO SPENDS WITHOUT THE MODEL GATE, AND WHO ACTS AS A MACHINE ── */
assert.deepEqual(having(/\badmitAiDispatch\b/), F("ai-dispatch-cap/ai-dispatch-safety-cap.server.ts heby-model/heby-model-generation.server.ts media-assets/async-generation-lifecycle.server.ts media-assets/request-media-generation.server.ts"), "every charge for a provider call is a known path");
assert.deepEqual(having(/\brecordWorkWithinAsMachine\b/), F("governed-machine-execution/execute-record-work-as-machine.server.ts organizational-work/write-work.server.ts"), "every machine act is a known path");
assert.deepEqual(having(/ActorType: "agent"|actorType: "agent"/), F("action-authorization/record-action-request.server.ts actor-shadow-read/service.ts work-artifacts/write-work-artifacts.server.ts"), "every file that writes an agent as the actor is known");

/* ── 3. WHO WORKS IN AN AGENT'S NAME ── */
const resolves = having(/\b(resolveAgentAuthorship|resolveAgentProposer)\(/);
assert.deepEqual(
  resolves,
  F(`
    action-authorization/agent-proposer.server.ts
    agent-origination/originate-action.server.ts
    agent-origination/originate-work-state.server.ts
    agent-work/assign-research-report.server.ts
    media-assets/async-generation-lifecycle.server.ts
    media-assets/request-media-generation.server.ts
    origination-availability/read-origination-availability.server.ts
    standing-agent-task/scheduled-agent-task.server.ts
    standing-research-authority/scheduled-research.server.ts
    work-artifacts/agent-authorship.server.ts
    work-artifacts/prepare-work-artifact.server.ts`),
  "every path that takes an agent to work for is a known path",
);
for (const brand of ["work-artifacts/agent-authorship.server.ts", "action-authorization/agent-proposer.server.ts"]) {
  assert.equal(source.get(brand)!.match(/agentId: [^,}]+, serviceVersion: /g)?.length, 2, `${brand}: every identity carries the service it was read under`);
}

/* ── 4. WHAT A RETURN IS REFUSED FOR ── */
const transition = source.get("agent-identity/suspend-durable-agent-identity.server.ts")!;
for (const reason of ["agent-has-usable-permits", "agent-has-valid-standing-envelope", "agent-has-task-permissions", "agent-has-standing-work"]) {
  assert.ok(transition.includes(`refused("${reason}")`), `reactivation asks: ${reason}`);
}
for (const file of ["suspend", "retire"]) {
  const code = source.get(`agent-identity/${file}-durable-agent-identity.server.ts`)!;
  assert.match(code, /resolveGovernanceAuthority\(tenant, \{ getDb: \(\) => tx /, `${file}: running work cannot starve the person who stops it`);
}

/* ── 5. THE STANDARD ITSELF ── */
const standard = read("../../docs/architecture-backlog/24-hebun-self-evolution-system.md");
const constitution = read("../../docs/architecture/00-enterprise-constitution.md");
assert.ok(standard.includes("## Execution authority standard"), "the standard is written down");
for (const rule of ["**Widen authority**", "**Change security policy**", "**Disable the audit mechanism**"]) {
  assert.ok(standard.includes(rule), `Heby may never by itself: ${rule}`);
}
for (const rule of ["widen its own authority", "change a security policy", "disable, bypass, or edit the audit mechanism"]) {
  assert.ok(constitution.includes(rule), `the constitution says Heby does not: ${rule}`);
}
for (let n = 1; n <= 8; n += 1) assert.match(standard.split("### What every agent execution path must do")[1]!, new RegExp(`^${n}\\. \\*\\*`, "m"), `rule ${n} stands`);

console.log("agent-revocation-1/execution-paths: PASS");
