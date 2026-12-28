/*
 * AGENT-WORK-PACKAGE-1 — bite-proofs. Each mutation removes ONE guard, and the package's Postgres suite must fail for
 * that guard's own reason.
 *
 *   P1 a run does not check the permission and the calls the person saw            P2 an unlinked draft is not looked for
 *   P3 an empty permission needs no confirmation                                   P4 a second start replaces the limits
 *   P5 a package is shown without Governance authority                             P6 an unhandable draft is offered anyway
 *   P7 the run fields are not checked before the permission is recorded            P8 a draft written under a permission is
 *      revised by an agent that has none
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

const ASSIGN = "src/features/agent-work/assign-work-draft.server.ts";
const GRANT = "src/features/agent-task-grant/agent-task-grant.server.ts";
const PACKAGE = "src/features/agent-work-package/work-package.server.ts";
const PG_SUITE = "tests/agent-work-package-1/package-postgres.ts";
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
    label: "P1 a run does not check the permission and calls the person saw",
    file: ASSIGN,
    suite: PG_SUITE,
    edits: [{ find: "if (!(await isTaskGrantRunCurrent(tenant, target.target.workItemId, agentId, input.runKey, { getDb: deps.getDb }))) return", replace: "if (false as boolean) return" }],
    because: "3: the old click again",
  },
  {
    label: "P2 a draft nobody linked is not looked for",
    file: ASSIGN,
    suite: PG_SUITE,
    edits: [{ find: "deps, granted.map((draft) => draft.artifactId));", replace: "deps, granted.slice(0, 0).map((draft) => draft.artifactId));" }],
    because: "3: and not after its draft exists",
  },
  {
    label: "P3 an empty permission needs no confirmation",
    file: GRANT,
    suite: PG_SUITE,
    edits: [{ find: "scope.inputRefs.length === 0 && !emptyScopeConfirmed)", replace: "scope.inputRefs.length === 0 && (false as boolean))" }],
    because: "7: an empty permission nobody confirmed",
  },
  {
    label: "P4 a second start replaces the limits",
    file: PACKAGE,
    suite: PG_SUITE,
    edits: [{ find: "    if (standing.inForce.some((grant) => grant.agentId === agent.agentId)) return refuse(\"already-started\");\n", replace: "" }],
    because: "3: a second start does not reset the limits",
  },
  {
    label: "P5 a package is shown without Governance authority",
    file: PACKAGE,
    suite: PG_SUITE,
    edits: [{ find: "    if (!(await mayDecide(tenant, deps))) return { status: \"refused\", reason: \"not-authorized\" };\n", replace: "" }],
    because: "5: a member is shown no package",
  },
  {
    label: "P6 a draft that may not travel is offered anyway",
    file: PACKAGE,
    suite: PG_SUITE,
    edits: [{ find: "const pending = mayTravel ? {", replace: "const pending = (true as boolean) ? {" }],
    because: "8: and it is not among the records",
  },
  {
    label: "P7 the run is not checked before the permission",
    file: PACKAGE,
    suite: PG_SUITE,
    edits: [{ find: "validateWorkArtifactInput({ ...run, content: \"-\" }).length === 0", replace: "(true as boolean)" }],
    because: "6: no title",
  },
  {
    label: "P8 a draft written under a permission is revised outside one",
    file: ASSIGN,
    suite: PG_SUITE,
    edits: [{ find: "if (await wasWrittenUnderGrant(tenant, artifactId, { getDb: deps.getDb }))", replace: "if (false as boolean)" }],
    because: "4b: an agent without a permission here",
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
  console.log(`agent-work-package-1/bite-proofs: ${bitten} mutations bit, 0 void`);
}

main();
