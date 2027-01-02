/*
 * T2A-RESUME-1 and the Tasks read (T1-T3) — BITE PROOFS. Remove one guard at a time; its suite must fail for that guard's own reason. Source-mutating:
 * run it only in a disposable tree. Children run one after another, and every file is restored and compared byte for byte.
 */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const HELD = "src/features/agent-draft-check/held-draft.server.ts";
const PREPARE = "src/features/work-artifacts/prepare-work-artifact.server.ts";
const PG = "tests/agent-work-package-1/package-postgres.ts";
const TASKS = "src/features/task-list/read-tasks.server.ts";
const BITES = [
  ["R1 the text is kept in the clear", HELD, "artifactId, ...sealed,", "artifactId, ...sealed, ciphertext: JSON.stringify(result),", PG, "10: the row holds no text"],
  ["R2 what it was written from is not bound", HELD, "JSON.stringify([PURPOSE, tenantId, rowId, basis])", "JSON.stringify([PURPOSE, tenantId, rowId])", PG, "10: other words"],
  ["R3 an expired draft is used", HELD, "and(here, sql`${uncheckedAgentDrafts.expiresAt} > now()`)", "here", PG, "10: expired"],
  ["R4 a used draft stays", HELD, "if (!rowId) return true;", "if (rowId || !rowId) return true;", PG, "4b: a filed draft is kept nowhere any more"],
  ["R5 an unanswered check shows the draft", "src/features/heby-runtime/response-validator.ts", 'if (draftSafety === "unanswered") fail(', "if (false as boolean) fail(", PG, "9: an answer that is no verdict"],
  ["R6 a failed draft is kept", PREPARE, "if (!open || ended) await held?.erase();", "if (ended) await held?.erase();", PG, "kept only while its check is open"],
  ["R7 a draft is paid for that cannot be checked", HELD, "slot.callsLeft >= 2", "slot.callsLeft >= 1", PG, "3: no call left for the check"],
  ["R8 a withdrawn permission leaves its draft", "src/features/agent-task-grant/agent-task-grant.server.ts", "await eraseDraftsOfPermissionWithin(tx, person.tenantId, workItemId, agentId);", "void eraseDraftsOfPermissionWithin;", PG, "10: a withdrawn permission takes the draft along"],
  ["R9 the draft is kept only after its check", PREPARE, 'if ((await held!.keep(paid)) === "refused") return null;', "void paid;", PG, "kept only while its check is open"],
  ["R10 a sensitive draft is shown unchecked", "src/features/heby-runtime/response-validator.ts", 'if (draftSafety === "sensitive") fail(', "if (false as boolean) fail(", PG, "9: a draft that may not be sent to its check"],
  ["R11 a sensitive draft is sent to the check", "src/features/agent-draft-check/check-draft.server.ts", "if (holdsSensitiveText(input.draft) || holdsSensitiveText(input.task)) return UNCHECKED;", "", PG, "9: a draft that may not be sent to its check"],
  ["R12 sensitive words are paid for", PREPARE, 'typeof input.prompt === "string" && holdsSensitiveText(input.prompt)', "(false as boolean)", PG, "9: words that may not travel cost nothing"],
  ["R13 a completed check is paid for again", PREPARE, "if (paidCheck) {", "if (paidCheck && (false as boolean)) {", PG, "10: a completed check is not paid for again"],
  ["R14 a completed check is not kept", PREPARE, "await held!.settle(paid, { verdict, correlationId });", "", PG, "10: a completed check is not paid for again"],
  ["R15 an open check is asked with no call left", HELD, 'if (!sealed.check && slot.callsLeft < 1) return { status: "check-not-affordable" };', "", PG, "10: an open check needs a call"],
  ["R16 a draft is filed after its 24 hours", HELD, "and(mine(rowId), sql`${uncheckedAgentDrafts.expiresAt} > now()`)", "mine(rowId)", PG, "10: 24 hours end during the check"],
  ["T1 the Tasks read forgets whose tasks", TASKS, "where w.tenant_id = ${t}\n", "where true\n", PG, "11: every task of this organization and no other"],
  ["T2 the Tasks read asks for no authority", TASKS, 'if (!(await authorityOf(tenant, deps)).authorized) return { status: "refused", reason: "not-authorized" };', "", PG, "reason: 'not-authorized'"],
  ["T3 a failed check is not shown as failed", TASKS, "when permit.failed then 'failed'", "", PG, "check-unanswered"],
] as const;

for (const [label, file, find, replace, suite, because] of BITES) {
  const original = readFileSync(file, "utf8");
  assert.equal(original.split(find).length - 1, 1, `${label}: the anchor must appear exactly once`);
  try {
    writeFileSync(file, original.replace(find, () => replace));
    const run = spawnSync(process.execPath, ["--import", "tsx", suite], { encoding: "utf8", env: process.env, maxBuffer: 64 * 1024 * 1024 });
    assert.notEqual(run.status, 0, `${label}: nothing failed`);
    assert.ok(`${run.stdout}${run.stderr}`.includes(because), `${label}: failed for another reason:\n${run.stderr.slice(-1500)}`);
    console.log(`BITE ${label}`);
  } finally {
    writeFileSync(file, original);
  }
  assert.equal(readFileSync(file, "utf8"), original);
}
console.log("t2a-resume-1/bite-proofs: OK");
