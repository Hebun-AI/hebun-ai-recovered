/*
 * T2A-RESUME-1 — who can reach a kept draft, and what the person is told. Its behaviour over PostgreSQL is section 10 of
 * agent-work-package-1/package-postgres.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { HEBUN_PREPARATION_REFUSAL_WORDING } from "../../src/components/operations-preparation/prepare-with-hebun";
import { describeWithheld, SENSITIVE_DRAFT_WORDING, UNCHECKED_WORDING } from "../../src/components/layout/heby/heby-work-draft-affordance";
import { codeOf } from "../helpers/durable-write-detector";

const src = path.join(process.cwd(), "src");
const read = (file: string) => codeOf(readFileSync(path.join(src, file), "utf8"));
const naming = (pattern: RegExp) => (readdirSync(src, { recursive: true }) as string[]).filter((file) => /\.tsx?$/.test(file) && pattern.test(read(file))).sort();

const HELD = "features/agent-draft-check/held-draft.server.ts";
/* One module names the table. No screen, source, memory, publication or other agent's seam does. */
assert.deepEqual(naming(/\buncheckedAgentDrafts\b|unchecked_agent_drafts/), ["db/schema/unchecked-agent-draft.ts", HELD].sort());
assert.deepEqual(naming(/held-draft\.server/), [
  "app/api/observation/scan/route.ts",
  "features/agent-task-grant/agent-task-grant.server.ts",
  "features/agent-work-package/work-package.server.ts",
  "features/heby-answer/model-answer.server.ts",
  "features/work-artifacts/prepare-work-artifact.server.ts",
]);
/* One seam opens them; the others erase, name the type, or ask only whether one waits. */
assert.match(read("features/agent-work-package/work-package.server.ts"), /import \{ paidDraftWaits \} from/);
assert.match(read(HELD), /paidDraftWaits\([^{]*\{\s*const rows = await db\s*\.select\(\{ id: uncheckedAgentDrafts\.id \}\)/, "and that answer holds nothing of the draft");
assert.deepEqual(naming(/\bheldDraftFor\(/), [HELD, "features/work-artifacts/prepare-work-artifact.server.ts"].sort());
assert.match(read("features/heby-answer/model-answer.server.ts"), /import type \{ HeldDraft \}/);
assert.match(read("features/heby-answer/model-answer.server.ts"), /heldDraft: options\.granted && options\.reviewDraft \? options\.heldDraft : undefined/, "honoured only for a checked draft under a permission");
/* No text, key or error detail reaches a log. */
for (const [line] of read(HELD).matchAll(/console\.[^\n]*/g)) assert.match(line, /^console\.warn\(JSON\.stringify\(\{ event: "[a-z-]+"(, reason: [^{}]*)? \}\)\);$/, line);
assert.match(read(HELD), /hkdfSync\("sha256", key\.material, tenantId, PURPOSE/, "one key per organization");
/* The cron bearer is asked before anything is erased. */
const route = read("app/api/observation/scan/route.ts");
assert.ok(route.indexOf("401") > 0 && route.indexOf("401") < route.indexOf("await eraseExpiredDrafts()"));

assert.match(UNCHECKED_WORDING, /nobody is shown it[\s\S]*24 hours[\s\S]*only the check is paid for/);
assert.equal(describeWithheld({ kind: "withheld", issueCodes: ["check-sensitive"] }), SENSITIVE_DRAFT_WORDING);
assert.match(SENSITIVE_DRAFT_WORDING, /does not send such text to another model[\s\S]*Nobody is shown it[\s\S]*not kept/);
assert.match(HEBUN_PREPARATION_REFUSAL_WORDING["task-grant-words-sensitive"], /Hebun was not asked|nothing was asked|not asked/i);
/* Our own database copies hold none of them: the table is dumped empty. */
assert.match(readFileSync("scripts/lib/production-migration.ts", "utf8"), /"--exclude-table-data=public\.unchecked_agent_drafts"/);
assert.match(HEBUN_PREPARATION_REFUSAL_WORDING["task-grant-check-not-covered"], /at least 2 calls/);
console.log("t2a-resume-1/reach-and-wording: OK");
