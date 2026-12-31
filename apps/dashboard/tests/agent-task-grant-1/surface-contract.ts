/*
 * AGENT-TASK-GRANT-1 — what the person is told. Every refusal has a sentence of its own that says the agent was
 * not asked, the wording never promises a wider permission, and the panel preselects nothing.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NOTHING_CHOSEN, TASK_GRANT_RUN_WORDING, TASK_GRANT_WRITE_WORDING, requestTaskGrantWithdrawal } from "../../src/components/layout/heby/agent-task-grant-panel";
import { POST } from "../../src/app/api/agent-task-grant/withdraw/route";
import { ASSIGN_REFUSAL_WORDING, HebyWorkDraftAffordance, REVISE_REFUSAL_WORDING, describeAssignment } from "../../src/components/layout/heby/heby-work-draft-affordance";
import { modelFallbackSentence } from "../../src/components/operations-preparation/prepare-with-hebun";
import { formatKnowledgeVersionRef, parseKnowledgeVersionRef } from "../../src/features/agent-task-grant/contracts";

for (const [reason, sentence] of Object.entries(TASK_GRANT_RUN_WORDING)) {
  assert.match(sentence, /agent was not asked/, `${reason} says nothing was asked`);
  assert.equal((ASSIGN_REFUSAL_WORDING as Record<string, string>)[reason], sentence);
  assert.equal((REVISE_REFUSAL_WORDING as Record<string, string>)[reason], sentence);
}
assert.equal(new Set(Object.values(TASK_GRANT_RUN_WORDING)).size, 9, "nine reasons, nine sentences");
assert.equal(new Set(Object.values(TASK_GRANT_WRITE_WORDING)).size, 12, "AGENT-WORK-PACKAGE-1 added one: an empty permission nobody confirmed; AGENT-REVOCATION-1 one: no permission for an agent out of service");
assert.equal(describeAssignment({ status: "refused", reason: "task-grant-expired" }, "Agent"), TASK_GRANT_RUN_WORDING["task-grant-expired"]);
assert.match(modelFallbackSentence({ kind: "unavailable", state: "TASK_GRANT_EXHAUSTED" }), /model was not asked/);

const node = "bb000000-0000-4000-8000-000000000001";
assert.equal(parseKnowledgeVersionRef(formatKnowledgeVersionRef(node)), node);
for (const bad of [node, `knowledge/${node} `, `Knowledge/${node}`, `knowledge/${node}@1`, "knowledge/", null, 7]) assert.equal(parseKnowledgeVersionRef(bad), null);

const panel = readFileSync(path.resolve(__dirname, "../../src/components/layout/heby/agent-task-grant-panel.tsx"), "utf8");
assert.match(panel, /useState<TaskGrantChoice>\(NOTHING_CHOSEN\)/, "the form by hand starts from nothing chosen");
assert.deepEqual([NOTHING_CHOSEN.includeRole, NOTHING_CHOSEN.refs, NOTHING_CHOSEN.emptyConfirmed], [false, [], false], "no role, no record, and no confirmation of either");
assert.ok(!/\.server"/.test(panel), "the panel imports no server seam, only its actions");

/* ═══ WITHDRAWING — there before anything is read, and never in line behind another request ═══════════════ */
const card = renderToStaticMarkup(createElement(HebyWorkDraftAffordance, { workItemId: node }));
assert.match(card, /Checking which agents are responsible/, "nothing has been read yet");
assert.match(card, /data-task-grant-withdraw="work"/, "and the withdrawal is already on the card");
const actions = readFileSync(path.resolve(__dirname, "../../src/app/(dashboard)/heby/work-state-origination-actions.ts"), "utf8");
assert.ok(!/withdrawTaskData/.test(actions), "a server action would wait behind the running call it is meant to end");

async function withdrawing(): Promise<void> {
  const asked: { url: unknown; init: RequestInit }[] = [];
  const answering = (body: string) => (async (url: unknown, init: RequestInit) => { asked.push({ url, init }); return new Response(body); }) as unknown as typeof fetch;
  const ask = (body: unknown) => requestTaskGrantWithdrawal({ workItemId: node, agentId: null, justification: "r".repeat(24) }, answering(typeof body === "string" ? body : JSON.stringify(body)));
  assert.match(await ask({ status: "withdrawn", grants: [{}] }), /You withdrew the permission\. No new model call starts under it\. A call that had already started cannot be called back/);
  assert.deepEqual([asked[0]!.url, asked[0]!.init.method, JSON.parse(String(asked[0]!.init.body)).agentId], ["/api/agent-task-grant/withdraw", "POST", null]);
  assert.ok(asked[0]!.init.signal, "a request that never answers ends");
  assert.match(await ask({ status: "refused", reason: "persistence-unavailable", withdrawn: 1 }), /^1 withdrawn, but at least one other could not be\. Withdraw again\.$/);
  assert.equal(await ask({ status: "refused", reason: "not-the-governance-authority", withdrawn: 0 }), TASK_GRANT_WRITE_WORDING["not-the-governance-authority"]);
  for (const unknown of ["<html>sign in</html>", { error: "cross-site" }, "null"]) assert.match(await ask(unknown), /cannot say whether the permission ended/, "an answer that is not Hebun's is never a success");

  const post = (headers: Record<string, string>, body: string) => POST(new Request("https://hebun.test/api/agent-task-grant/withdraw", { method: "POST", headers, body }));
  for (const site of ["cross-site", "same-site", "none", ""]) assert.equal((await post(site ? { "sec-fetch-site": site } : {}, "{}")).status, 403, `${site || "an absent header"} is refused`);
  for (const body of ["not json", "null", "7"]) assert.equal((await post({ "sec-fetch-site": "same-origin" }, body)).status, 400);
}

withdrawing().then(
  () => console.log("agent-task-grant-1/surface-contract: OK"),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
