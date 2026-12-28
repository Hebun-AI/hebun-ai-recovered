/*
 * HEBY-COORDINATOR-1 — what the person is shown, and what the plan may reach.
 *
 *   1  the model is told the closed shape, is told nothing about the organization, and its words are Hebun's constants
 *   2  who writes and reads the plan tables, and who may ask for a plan or approve one
 *   3  the plan seam accepts, permits, links and sends nothing itself
 *   4  every refusal and standing has a sentence; nothing runs or is stored without a click
 *   5  taking a task out keeps the references of the others right
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { COORDINATION_REFUSAL_WORDING, CoordinationProgress, STANDING_WORDING } from "../../src/components/agents/coordination-plan";
import { PLAN_PROPOSAL_INSTRUCTIONS } from "../../src/features/heby-coordination/coordination-plan.server";
import { MAX_PLAN_STEPS, MODEL_PLAN_STEPS, parsePlanChoices, withoutStep, WORK_KINDS, type PlanProgressRead } from "../../src/features/heby-coordination/contracts";
import { WORK_ARTIFACT_TYPES, CONTENT_DESTINATIONS } from "../../src/features/work-artifacts/contracts";
import { codeOf } from "../helpers/durable-write-detector";

const src = path.join(process.cwd(), "src");
const read = (file: string) => readFileSync(path.join(src, file), "utf8");
const files = (readdirSync(src, { recursive: true }) as string[]).filter((file) => /\.tsx?$/.test(file));
const naming = (pattern: RegExp) => files.filter((file) => pattern.test(codeOf(read(file)))).sort();
const SEAM = codeOf(read("features/heby-coordination/coordination-plan.server.ts"));
const SCREEN = codeOf(read("components/agents/coordination-plan.tsx"));

/* 1 */
const told = String(PLAN_PROPOSAL_INSTRUCTIONS);
for (const word of [...Object.keys(WORK_KINDS), ...WORK_ARTIFACT_TYPES, ...CONTENT_DESTINATIONS, `never more than ${MODEL_PLAN_STEPS}`]) assert.ok(told.includes(word), word);
assert.ok(!/\$\{(?!MODEL_PLAN_STEPS|Object\.keys\(WORK_KINDS\))/.test(/PLAN_PROPOSAL_INSTRUCTIONS = [\s\S]*?\n\);/.exec(SEAM)![0]), "only closed constants are written into it");

/* 2 */
assert.deepEqual(naming(/\bcoordinationPlans\b|\bcoordinationPlanSteps\b/), ["db/schema/coordination-plan.ts", "features/heby-coordination/coordination-plan.server.ts", "features/heby-coordination/read-plan.server.ts"]);
assert.deepEqual(naming(/\.insert\(coordinationPlan/), ["features/heby-coordination/coordination-plan.server.ts"], "one writer");
assert.deepEqual(naming(/\b(proposeCoordinationPlan|approveCoordinationPlan|reviewCoordinationPlan)\(/), ["app/(dashboard)/heby/coordination-plan-actions.ts", "features/heby-coordination/coordination-plan.server.ts"], "no agent, schedule or model path plans or approves");
assert.doesNotMatch(codeOf(read("app/(dashboard)/heby/coordination-plan-actions.ts")), /tenantId|userId|authorized/, "no authority-shaped field crosses from the client");
for (const name of ["proposeCoordinationPlan", "reviewCoordinationPlan", "approveCoordinationPlan"]) {
  const body = new RegExp(`export async function ${name}\\([\\s\\S]*?\\n\\}\\n`).exec(SEAM)![0];
  const asked = body.indexOf("await mayDecide(");
  assert.ok(asked > 0, name);
  for (const later of ["askForPlan(", "record(", "domainsInService("]) assert.ok(body.indexOf(later) === -1 || body.indexOf(later) > asked, `${name}: authority is asked before ${later}`);
}

/* 3 */
assert.ok(!/acceptArtifactRevision|withdrawTaskData|grantTaskData|declareWorkEvidenceReference|assignWorkDraft|continueWorkPackage/.test(SEAM));
assert.equal([...SEAM.matchAll(/startWorkPackage\(/g)].length, 1, "approval starts the first task and no other");

/* 4 */
for (const [reason, sentence] of Object.entries({ ...COORDINATION_REFUSAL_WORDING, ...STANDING_WORDING })) assert.ok(sentence.length >= 6, reason);
assert.ok(!/setInterval|setTimeout|localStorage|sessionStorage|useEffect/.test(SCREEN), "nothing runs by itself, and nothing is stored");
const plan: PlanProgressRead = {
  status: "read", planId: "p", goal: "The goal", approvedAt: "2026-12-28T00:00:00.000Z", current: "w2",
  steps: [{ stepNo: 1, title: "One", workItemId: "w1", agentName: "Ada", standing: "done" }, { stepNo: 2, title: "Two", workItemId: "w2", agentName: "Bo", standing: "not-started" }],
};
const shown = (first: PlanProgressRead) => renderToStaticMarkup(createElement(CoordinationProgress, { planId: "p", first }));
assert.match(shown(plan), /data-coordination-stage="running"[\s\S]*Ada · draft accepted[\s\S]*Bo · not started[\s\S]*data-work-package-stage="reading"/);
assert.match(shown({ ...plan, current: null }), /Plan finished/);
assert.match(shown({ status: "unavailable" }), /unknown, not absent/);
assert.match(shown({ status: "refused", reason: "plan-unresolved" }), /could not be found/);

/* 5 */
const step = (title: string, uses: number[]) => ({ title, instruction: "I", artifactType: "operational-plan" as const, intendedDestination: null, uses });
assert.deepEqual(withoutStep([step("a", []), step("b", [1]), step("c", [1, 2])], 2), [step("a", []), step("c", [1])]);
assert.deepEqual(withoutStep([step("a", []), step("b", [1]), step("c", [1, 2])], 1), [step("b", []), step("c", [1])]);
assert.equal(parsePlanChoices(Array.from({ length: MAX_PLAN_STEPS + 1 }, () => ({ ...step("a", []), workDomainId: null, agentId: null })), false), null);

console.log("heby-coordinator-1/surface-and-firewall: OK");
