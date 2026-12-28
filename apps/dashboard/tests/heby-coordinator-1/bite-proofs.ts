/*
 * HEBY-COORDINATOR-1 — bite-proofs. Each mutation removes ONE guard, and the coordination suite must fail for that
 * guard's own reason.
 *
 * Source-mutating: run it in a disposable tree, alone.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const ROOT = process.cwd();
const abs = (f: string): string => path.join(ROOT, f);
const read = (f: string): string => readFileSync(abs(f), "utf8");
const sha = (s: string): string => createHash("sha256").update(s).digest("hex");

const PLAN = "src/features/heby-coordination/coordination-plan.server.ts";
const READS = "src/features/heby-coordination/read-plan.server.ts";
const CONTRACTS = "src/features/heby-coordination/contracts.ts";
const PACKAGE = "src/features/agent-work-package/work-package.server.ts";
const PG_SUITE = "tests/heby-coordinator-1/coordination-postgres.ts";
const CHILD_TIMEOUT_MS = 300_000;

interface Run {
  readonly ok: boolean;
  readonly void: boolean;
  readonly output: string;
}

function runSuite(suite: string): Run {
  const result = spawnSync(process.execPath, ["--import", "tsx", suite], {
    cwd: ROOT,
    encoding: "utf8",
    env: process.env,
    maxBuffer: 64 * 1024 * 1024,
    timeout: CHILD_TIMEOUT_MS,
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  /* A kill leaves `signal` set and `status` null. Neither is an assertion result. */
  const killed = result.signal !== null || result.status === null;
  return { ok: result.status === 0, void: killed, output };
}

interface Edit {
  readonly find: string;
  readonly replace: string;
}

interface Mutation {
  readonly label: string;
  readonly file: string;
  readonly suite: string;
  readonly edits: readonly Edit[];
  /** A PRODUCT REASON CODE or an EXPLICIT assertion message — never a bare English word. */
  readonly because: string;
}

const MUTATIONS: readonly Mutation[] = [
  {
    label: "C1 a plan is approved without Governance authority",
    file: PLAN,
    suite: PG_SUITE,
    edits: [{ find: "    if (!(await mayDecide(tenant, deps))) return refuse(\"not-the-governance-authority\");\n    const responsible", replace: "    const responsible" }],
    because: "6: a member approves",
  },
  {
    label: "C2 an agent that is not responsible is accepted",
    file: PLAN,
    suite: PG_SUITE,
    edits: [{ find: "if (!steps.every((step) => responsible.get(step.workDomainId!)!.some((agent) => agent.agentId === step.agentId))) return", replace: "if (responsible.size < 0) return" }],
    because: "6: another organization approves with these agents",
  },
  {
    label: "C3 a second approval of the same proposal is a new plan",
    file: PLAN,
    suite: PG_SUITE,
    edits: [{ find: ".values({ ...authored, requestKey, goal,", replace: ".values({ ...authored, requestKey: randomUUID(), goal," }],
    because: "4: five at once, one plan",
  },
  {
    label: "C4 private words are recorded and sent",
    file: PLAN,
    suite: PG_SUITE,
    edits: [{ find: "if (!sayNothingPrivate(goal, steps)) return", replace: "if (false as boolean) return" }],
    because: "6: a task with contact details",
  },
  {
    label: "C5 the model's answer may hold more than was asked",
    file: CONTRACTS,
    suite: PG_SUITE,
    edits: [{ find: "Object.keys(value).every((key) => allowed.includes(key))", replace: "Object.keys(value).length + allowed.length > 0" }],
    because: "2: an extra key",
  },
  {
    label: "C6 a plan is read across organizations",
    file: READS,
    suite: PG_SUITE,
    edits: [{ find: ".where(and(eq(coordinationPlans.tenantId, tenantId), eq(coordinationPlans.id, planId)))", replace: ".where(and(eq(coordinationPlans.id, planId)))" }],
    because: "6: another organization reads",
  },
  {
    label: "C7 the agent is not told its task",
    file: PACKAGE,
    suite: PG_SUITE,
    edits: [{ find: "return planned && plannedTaskText(planned.step);", replace: "return planned && null;" }],
    because: "3: ENGINEER is told its task",
  },
  {
    label: "C8 a started task of the plan is proposed again",
    file: PACKAGE,
    suite: PG_SUITE,
    edits: [{ find: "if (next.standing !== \"not-started\") return", replace: "if (false as boolean) return" }],
    because: "5: a started task is not proposed again",
  },
  {
    label: "C9 a plan's task is offered outside its plan",
    file: PACKAGE,
    suite: PG_SUITE,
    edits: [{ find: " && !planned.has(item.workItemId))", replace: ")" }],
    because: "8: ",
  },
  {
    label: "C10 other words under a recorded request count as that plan",
    file: PLAN,
    suite: PG_SUITE,
    edits: [{ find: "throw new RecordedOtherwise();", replace: "void RecordedOtherwise;" }],
    because: "4: an instruction changed after it was recorded",
  },
  {
    label: "C11 an agent is asked again for a draft a person corrected",
    file: PACKAGE,
    suite: PG_SUITE,
    edits: [{ find: "const all = [...drafts, ...byPeople];", replace: "const all = [...drafts, ...byPeople.slice(byPeople.length)];" }],
    because: "4b: a corrected draft still waits for a decision",
  },
];

const voided: string[] = [];
let bitten = 0;

function withMutation(
  label: string,
  file: string,
  edits: readonly Edit[],
  body: () => void,
): void {
  const original = read(file);
  const before = sha(original);

  /* EVERY ANCHOR MUST BE UNIQUE. `replace` takes the first match; two matches is a different proof. */
  let mutated = original;
  for (const edit of edits) {
    const occurrences = mutated.split(edit.find).length - 1;
    assert.equal(
      occurrences,
      1,
      `${label}: the mutation anchor must appear exactly once in ${file}, found ${occurrences} — ` +
        `a non-unique anchor mutates a line the proof did not choose`,
    );
    mutated = mutated.replace(edit.find, edit.replace);
  }

  try {
    writeFileSync(abs(file), mutated, "utf8");
    assert.notEqual(
      sha(read(file)),
      before,
      `${label}: the mutation did not reach ${file} — the proof would be vacuous`,
    );
    /* EVERY edit landed, by exact content — a partial application is a different proof. */
    assert.equal(
      read(file),
      mutated,
      `${label}: ${file} on disk is not the text this proof composed — the mutation is partial`,
    );
    body();
  } finally {
    writeFileSync(abs(file), original, "utf8");
    assert.equal(sha(read(file)), before, `${label}: ${file} was not restored byte-identically`);
  }
}

function main(): void {
  for (const mutation of MUTATIONS) {
    withMutation(mutation.label, mutation.file, mutation.edits, () => {
      const run = runSuite(mutation.suite);
      if (run.void) {
        voided.push(mutation.label);
        return;
      }
      assert.equal(
        run.ok,
        false,
        `${mutation.label}: the suite still PASSED — the guard it targets does not bite`,
      );
      assert.ok(
        run.output.includes(mutation.because),
        `${mutation.label}: the suite failed, but not for the intended reason. Expected output ` +
          `containing "${mutation.because}".\n--- actual ---\n${run.output.slice(-2500)}`,
      );
    });
    if (!voided.includes(mutation.label)) {
      bitten += 1;
      console.log(`BITE ${mutation.label}`);
    }
  }

  assert.deepEqual(voided, [], `these proofs were VOID (child killed), not passes: ${voided.join(", ")}`);
  assert.equal(bitten, MUTATIONS.length, "every mutation must have been proved to bite");
  console.log(`heby-coordinator-1/bite-proofs: ${bitten} mutations bit, 0 void`);
}

main();
