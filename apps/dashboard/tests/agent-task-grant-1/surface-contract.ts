/*
 * AGENT-TASK-GRANT-1 — what the person is told. Every refusal has a sentence of its own that says the agent was
 * not asked, the wording never promises a wider permission, and the panel preselects nothing.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { TASK_GRANT_RUN_WORDING, TASK_GRANT_WRITE_WORDING } from "../../src/components/layout/heby/agent-task-grant-panel";
import { ASSIGN_REFUSAL_WORDING, REVISE_REFUSAL_WORDING, describeAssignment } from "../../src/components/layout/heby/heby-work-draft-affordance";
import { modelFallbackSentence } from "../../src/components/operations-preparation/prepare-with-hebun";
import { formatKnowledgeVersionRef, parseKnowledgeVersionRef } from "../../src/features/agent-task-grant/contracts";

for (const [reason, sentence] of Object.entries(TASK_GRANT_RUN_WORDING)) {
  assert.match(sentence, /agent was not asked/, `${reason} says nothing was asked`);
  assert.equal((ASSIGN_REFUSAL_WORDING as Record<string, string>)[reason], sentence);
  assert.equal((REVISE_REFUSAL_WORDING as Record<string, string>)[reason], sentence);
}
assert.equal(new Set(Object.values(TASK_GRANT_RUN_WORDING)).size, 8, "eight reasons, eight sentences");
assert.equal(new Set(Object.values(TASK_GRANT_WRITE_WORDING)).size, 10);
assert.equal(describeAssignment({ status: "refused", reason: "task-grant-expired" }, "Agent"), TASK_GRANT_RUN_WORDING["task-grant-expired"]);
assert.match(modelFallbackSentence({ kind: "unavailable", state: "TASK_GRANT_EXHAUSTED" }), /model was not asked/);

const node = "bb000000-0000-4000-8000-000000000001";
assert.equal(parseKnowledgeVersionRef(formatKnowledgeVersionRef(node)), node);
for (const bad of [node, `knowledge/${node} `, `Knowledge/${node}`, `knowledge/${node}@1`, "knowledge/", null, 7]) assert.equal(parseKnowledgeVersionRef(bad), null);

const panel = readFileSync(path.resolve(__dirname, "../../src/components/layout/heby/agent-task-grant-panel.tsx"), "utf8");
assert.match(panel, /useState\(false\)/, "the role starts unselected");
assert.match(panel, /useState<readonly string\[\]>\(\[\]\)/, "no record starts selected");
assert.ok(!/\.server"/.test(panel), "the panel imports no server seam, only its actions");

console.log("agent-task-grant-1/surface-contract: OK");
