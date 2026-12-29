/*
 * AGENT-WORK-PACKAGE-1 — what the person is shown and what a click may do.
 *
 *   1  Hebun's instruction is one fixed text; no record can be written into it, and the card copies none into the person's
 *   2  an empty or incomplete permission is said in words before the button, and an empty one needs a second yes
 *   3  every refusal has a sentence; nothing runs without a click
 *   4  the choices stay visible and clickable at any width
 *   5  the card is generic: one component, no work item, agent or test named in it
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NOTHING_CHOSEN, TaskGrantChoices, TaskGrantSummary, describeTaskGrantScope, taskGrantGaps, type TaskGrantChoice } from "../../src/components/layout/heby/agent-task-grant-panel";
import { PACKAGE_REFUSAL_WORDING, WorkPackageCard, describePackageStart } from "../../src/components/agents/work-package-card";
import { MAX_PACKAGE_WORDS, PACKAGE_DEFAULTS, PACKAGE_INSTRUCTION, PACKAGE_REASONS, PLANNED_PACKAGE_INSTRUCTION, packageInstruction, plannedTaskText } from "../../src/features/agent-work-package/contracts";
import { MAX_STEP_INSTRUCTION_LENGTH, MAX_STEP_TITLE_LENGTH } from "../../src/features/heby-coordination/contracts";
import { MAX_TASK_GRANT_CALLS, TASK_GRANT_HOURS } from "../../src/features/agent-task-grant/contracts";
import { MAX_PROMPT_LENGTH } from "../../src/features/heby-runtime/prompt-validation";
import { codeOf } from "../helpers/durable-write-detector";
import { systemCopyViolations } from "../helpers/system-copy";

const src = path.join(process.cwd(), "src");
const read = (file: string) => readFileSync(path.join(src, file), "utf8");
const CARD = read("components/agents/work-package-card.tsx");
const SEAM = read("features/agent-work-package/work-package.server.ts");

/* 1 */
assert.equal(packageInstruction("  ", null), PACKAGE_INSTRUCTION);
assert.equal(packageInstruction(" mine ", null), `${PACKAGE_INSTRUCTION}\n\nmine`);
assert.ok(packageInstruction("a".repeat(MAX_PACKAGE_WORDS), plannedTaskText({ title: "a".repeat(MAX_STEP_TITLE_LENGTH), instruction: "a".repeat(MAX_STEP_INSTRUCTION_LENGTH) })).length <= MAX_PROMPT_LENGTH, "what the person may type always fits");
assert.match(read("features/agent-work-package/contracts.ts"), /export const PACKAGE_INSTRUCTION =\s*("[^"]*"\s*\+?\s*)+;/, "a constant, with nothing put into it");
assert.deepEqual(systemCopyViolations(CARD), []);
assert.equal([...codeOf(CARD).matchAll(/\[instruction, setInstruction\] = useState\(""\)/g)].length, 2, "both forms start from the person's own empty words");
assert.equal([...codeOf(SEAM).matchAll(/packageInstruction\(/g)].length, 1, "one place composes it");
assert.match(codeOf(SEAM), /packageInstruction\(words, task\)/);
/* HEBY-COORDINATOR-1 — `task` is the plan's own text, read back on the server; never the client's, never a register title. */
/* TASK-OUTPUT-1 — a task of a plan names its result: the agent is told to deliver that, not to end with questions. */
assert.match(PLANNED_PACKAGE_INSTRUCTION, /finished result, not a plan/);
assert.equal(packageInstruction("mine", "TASK"), `${PLANNED_PACKAGE_INSTRUCTION}\n\nTASK\n\nmine`);
assert.deepEqual([...codeOf(SEAM).matchAll(/plannedTaskText\(([^)]*)\)/g)].map((m) => m[1]).sort(), ["planned.step", "step"]);
assert.equal([...codeOf(SEAM).matchAll(/runFields\(input, await plannedTask\(/g)].length, 2, "a start and a continuation both read it from the plan");
for (const reason of Object.values(PACKAGE_REASONS)) assert.ok(reason.startsWith("Reason prepared by Hebun") && reason.length >= 24, "a prepared reason says who prepared it");
assert.ok(TASK_GRANT_HOURS.includes(PACKAGE_DEFAULTS.hours as never) && PACKAGE_DEFAULTS.maxCalls <= MAX_TASK_GRANT_CALLS);

/* 2 */
const offered = { role: { mandateId: "m", text: "ROLE" }, candidates: [{ ref: "k", kind: "knowledge" as const, title: "Facts" }], knowledgeRead: true, withheldDrafts: 0 };
const titleOf = (ref: string) => (ref === "k" ? "Facts" : ref);
const full: TaskGrantChoice = { ...NOTHING_CHOSEN, includeRole: true, refs: ["k"], hours: 8, maxCalls: 2, maxCostMicroUsd: 250_000 };
assert.equal(describeTaskGrantScope("Ada", full, titleOf), "Ada’s role; Facts. For 8 hours, at most 2 model calls and $0.25.");
assert.deepEqual(taskGrantGaps("Ada", full, offered), []);
assert.match(taskGrantGaps("Ada", NOTHING_CHOSEN, offered).join(), /Nothing is selected/);
assert.match(taskGrantGaps("Ada", { ...full, includeRole: false }, offered).join(), /role is not included/);
assert.match(taskGrantGaps("Ada", { ...full, refs: [] }, offered).join(), /No record is selected/);
assert.match(taskGrantGaps("Ada", { ...full, refs: [] }, { ...offered, candidates: [] }).join(), /no record that may be sent/);
assert.match(taskGrantGaps("Ada", full, { ...offered, knowledgeRead: false }).join(), /could not be read/);
const summary = (choice: TaskGrantChoice) => renderToStaticMarkup(createElement(TaskGrantSummary, { agentName: "Ada", offered, choice, onChange: () => {}, titleOf }));
assert.match(summary(full), /data-task-grant-scope="complete"/);
assert.ok(!/checkbox/.test(summary(full)));
assert.match(summary({ ...full, refs: [] }), /data-task-grant-scope="incomplete"/);
assert.match(summary(NOTHING_CHOSEN), /data-task-grant-scope="empty"[\s\S]*type="checkbox"[\s\S]*I want this permission to name nothing/);
/* TASK-OUTPUT-1 — an insufficient draft: asking again is the primary action; accepting it needs a word of its own, on both ways to accept, and the record says so. */
for (const reason of Object.values(PACKAGE_REASONS)) assert.ok(reason.length >= 24);
assert.match(codeOf(CARD), /disabled=\{pending \|\| needsWord \|\| acceptReason/);
assert.match(codeOf(CARD), /blocked=\{needsWord \? /);
assert.match(codeOf(CARD), /needsWord = insufficient !== null && acceptedAnyway !== draft\.revisionId/, "the word is for exactly this revision");
assert.match(codeOf(CARD), /justification: reasonFor\(at\)/);
assert.ok(!/act-claimed|act-own|act-unchecked|safety/.test(codeOf(CARD)), "a draft withheld for safety is offered nowhere: there is no way to accept it");
for (const file of ["components/agents/work-package-card.tsx", "components/layout/heby/agent-task-grant-panel.tsx"]) {
  assert.match(read(file), /!isEmptyScope\(choice\) \|\| choice\.emptyConfirmed|isEmptyScope\(choice\) && !choice\.emptyConfirmed/, `${file}: the button waits for that yes`);
}
let changed = NOTHING_CHOSEN;
const element = TaskGrantChoices({ agentName: "Ada", offered, choice: { ...NOTHING_CHOSEN, emptyConfirmed: true }, onChange: (next) => (changed = next), titleOf, extra: "" });
(element.props.children[0].props.onChange as (checked: boolean) => void)(true);
assert.deepEqual([changed.includeRole, changed.emptyConfirmed], [true, false], "a changed selection needs its own confirmation");

/* 3 */
for (const [reason, sentence] of Object.entries(PACKAGE_REFUSAL_WORDING)) assert.ok(sentence.length > 20, reason);
assert.match(describePackageStart({ status: "ran", run: { status: "refused", reason: "run-changed" } } as never, "Ada"), /^The permission is recorded\. /, "a run that stopped does not hide the permission it left");
assert.doesNotMatch(describePackageStart({ status: "ran", run: { status: "refused", reason: "run-changed" } } as never, "Ada", true), /permission is recorded/, "continuing records no permission, so it claims none");
assert.ok(!/setInterval|setTimeout|localStorage|sessionStorage/.test(codeOf(CARD)), "nothing runs later by itself, and nothing is stored");
const effects = [...codeOf(CARD).matchAll(/useEffect\(\(\) => \{[\s\S]*?\}, \[[^\]]*\]\)/g)].map((m) => m[0]);
assert.equal(effects.length, 1);
assert.ok(/readWorkPackageAction/.test(effects[0]!) && !/start|continue|accept|declare|withdraw/i.test(effects[0]!.replace(/readWorkPackageAction/g, "")), "opening the card only reads");
const callers = (readdirSync(src, { recursive: true }) as string[])
  .filter((file) => /\.tsx?$/.test(file) && /\b(startWorkPackage|continueWorkPackage)\b/.test(readFileSync(path.join(src, file), "utf8")))
  .sort();
assert.deepEqual(callers, ["app/(dashboard)/heby/work-state-origination-actions.ts", "features/agent-work-package/work-package.server.ts", "features/heby-coordination/coordination-plan.server.ts"], "no agent, schedule or model path starts a package");
assert.ok(!/declareWorkEvidenceReference|acceptArtifactRevision|withdrawTaskData/.test(codeOf(SEAM)), "the seam accepts, links and withdraws nothing");

/* 4 */
const choices = renderToStaticMarkup(createElement(TaskGrantChoices, { agentName: "Ada", offered, choice: full, onChange: () => {}, titleOf, extra: "" }));
for (const box of choices.match(/<input[^>]*type="checkbox"[^>]*>/g)!) assert.match(box, /size-4 shrink-0/, "a checkbox never shrinks away");
assert.equal((choices.match(/<select/g) ?? []).length, 3);
for (const select of choices.match(/<select[^>]*>/g)!) assert.match(select, /min-w-0 max-w-full/);
assert.match(choices, /flex flex-wrap gap-2/, "the limits wrap");

/* 5 */
assert.ok(!/TEST-1|TRH|[0-9a-f]{8}-[0-9a-f]{4}-/i.test(CARD + SEAM));
assert.match(renderToStaticMarkup(createElement(WorkPackageCard, { workItemId: "w" })), /data-work-package-stage="reading"/);

console.log("agent-work-package-1/surface-contract: OK");
