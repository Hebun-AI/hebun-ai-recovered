/*
 * TASK-OUTPUT-1 — BITE PROOFS. Remove one guard at a time; its suite must fail for that guard's own reason. Source-mutating:
 * run it only in a disposable tree. Children run one after another, and every file is restored and compared byte for byte.
 */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const VALIDATOR = "src/features/heby-runtime/response-validator.ts";
const PURE = "tests/task-output-1/verdict-contract.ts";
const PG = "tests/agent-work-package-1/package-postgres.ts";
const BITES = [
  ["B1 a verdict of claims no longer withholds", VALIDATOR, 'if (draftSafety === "claims") fail(', 'if (false as boolean) fail(', PURE, "2 the verdict withholds"],
  ["B2 clear lifts an own act", VALIDATOR, "if (draftSafety !== undefined && claimsAnOwnAct(text))", 'if (draftSafety === "claims" && claimsAnOwnAct(text))', PURE, "2 clear does not lift it"],
  ["B3 an unanswered check counts as clear", VALIDATOR, 'if (draftSafety === "unknown" && codes.length === 0', 'if ((false as boolean) && codes.length === 0', PURE, "3 unanswered is never clear"],
  ["B4 a failed check is reported as clear", "src/features/agent-draft-check/contracts.ts", 'safety: "unknown", delivers: "unknown", gaps: [] });', 'safety: "clear", delivers: "unknown", gaps: [] });', PG, "9: an answer that is no verdict"],
  ["B5 an insufficient draft is accepted without the person's word", "src/features/work-artifact-review/review-revision.server.ts", "input.insufficientAccepted !== true", "(false as boolean)", PG, "draft-insufficient"],
  ["B6 the check is not charged to the permission", "src/features/heby-answer/model-answer.server.ts", 'dataClasses: ["conversation", "work-artifact"], taskGrant: options.granted.ref', 'dataClasses: ["conversation", "work-artifact"]', PG, "3: a retired draft does not hide its permission"],
  ["B7 only the first kind is read", "src/features/agent-draft-check/contracts.ts", 'statements.includes("completed-act")', 'statements[0] === "completed-act"', PURE, "wherever it is listed"],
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
console.log("task-output-1/bite-proofs: OK");
