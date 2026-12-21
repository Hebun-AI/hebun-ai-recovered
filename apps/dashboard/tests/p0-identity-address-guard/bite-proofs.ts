/*
 * P0 bite-proofs — each load-bearing line of the identity-address guard is mutated in source, the
 * suite that owns it is run, and it must fail FOR THE STATED REASON. One deliberately correct change
 * must PASS, so the suite is shown to be strict rather than brittle. Sources are restored
 * byte-identically and verified by sha256. Sequential; every run is bounded by a timeout.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const ROOT = process.cwd();
const abs = (f: string) => path.join(ROOT, f);
const read = (f: string) => readFileSync(abs(f), "utf8");
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

const SUITE = "tests/p0-identity-address-guard/runtime-guard.ts";
const MATCH = "src/features/auth-runtime/identity-address-match.ts";
const GUARD = "src/features/auth-runtime/identity-address-guard.server.ts";
const GENERATOR = "src/features/heby-model/heby-model-generation.server.ts";

interface Mutation {
  readonly label: string;
  readonly file: string;
  readonly find: string;
  readonly replace: string;
  /** The assertion message the suite must fail with; null = the suite must PASS. */
  readonly expect: string | null;
}

const MUTATIONS: readonly Mutation[] = [
  { label: "M1 the gate lets a found address through", file: GENERATOR, find: 'if (identity.status !== "clear") {', replace: 'if (identity.status === "unavailable") {', expect: "a member address in grounding is refused" },
  { label: "M2 the check ignores the projected evidence", file: GENERATOR, find: "textOf({ ...request, ...(authorizedEvidence ? { evidence: authorizedEvidence } : {}) }),", replace: "textOf(request),", expect: "the projected evidence actually sent is what is checked" },
  { label: "M3 case folding removed", file: MATCH, find: "    .toLowerCase()\n", replace: "", expect: "upper case" },
  { label: "M4 compatibility decomposition (NFKD) removed", file: MATCH, find: '    .normalize("NFKD")\n', replace: "", expect: "fullwidth commercial at (U+FF20)" },
  { label: "M5 Turkish dotless ı not folded", file: MATCH, find: '    .replace(/ı/g, "i");', replace: "    ;", expect: "Turkish dotless ı folds to i" },
  { label: "M6 percent-decoding removed", file: MATCH, find: 'return percentDecode(text.replace(IGNORABLE, "")', replace: 'return (text.replace(IGNORABLE, "")', expect: "percent-encoded @" },
  { label: "M6b percent runs decoded byte by byte (not UTF-8)", file: MATCH, find: "UTF8.decode(Uint8Array.from(run.match(/%[0-9a-f]{2}/gi)!.map((h) => parseInt(h.slice(1), 16)))),", replace: 'run.match(/%[0-9a-f]{2}/gi)!.map((h) => String.fromCharCode(parseInt(h.slice(1), 16))).join(""),', expect: "a percent-encoded zero-width space is dropped too" },
  { label: "M6d invisible characters kept", file: MATCH, find: "const IGNORABLE = /[\\p{Default_Ignorable_Code_Point}\\p{Cf}]/gu;", replace: "const IGNORABLE = /(?!)/gu;", expect: "a zero-width space before @ is dropped" },
  { label: "M6e only format characters dropped (not default-ignorables)", file: MATCH, find: "const IGNORABLE = /[\\p{Default_Ignorable_Code_Point}\\p{Cf}]/gu;", replace: "const IGNORABLE = /\\p{Cf}/gu;", expect: "a default-ignorable filler (U+115F) is dropped" },
  { label: "M6f a single canonicalisation round", file: MATCH, find: "for (let n = 0; n < MAX_ROUNDS; n += 1) {", replace: "for (let n = 0; n < 1; n += 1) {", expect: "a fullwidth percent escape is recognised" },
  { label: "M6i no local-part boundary", file: MATCH, find: " && !extendsLocal(hay, at - length)", replace: "", expect: "the local part must start on an address boundary" },
  { label: "M6j no domain boundary", file: MATCH, find: "const EXTENDS_DOMAIN = /^(?:[\\p{L}\\p{N}-]|\\.[\\p{L}\\p{N}])/u;", replace: "const EXTENDS_DOMAIN = /^(?:\\.[\\p{L}\\p{N}])/u;", expect: "the domain must end on an address boundary" },
  { label: "M6k a longer domain accepted", file: MATCH, find: "const EXTENDS_DOMAIN = /^(?:[\\p{L}\\p{N}-]|\\.[\\p{L}\\p{N}])/u;", replace: "const EXTENDS_DOMAIN = /^(?:[\\p{L}\\p{N}-])/u;", expect: "a longer domain is a different domain" },
  { label: "M6l an apostrophe does not extend a local part", file: MATCH, find: "const EXTENDS_LOCAL = /[\\p{L}\\p{N}.%+'-]$/u;", replace: "const EXTENDS_LOCAL = /[\\p{L}\\p{N}.%+-]$/u;", expect: "an apostrophe before the local part extends it" },
  { label: "M11 P1: the stored address is trimmed again", file: MATCH, find: "    const folded = stored.text;\n", replace: "    const folded = stored.text.trim();\n", expect: "P1: a stored address whose local part is an escape is matched as stored" },
  { label: "M12 P1: an unrepresentable stored address is skipped", file: MATCH, find: 'if (!stored.resolved || at <= 0 || at === folded.length - 1) return "unresolved";', replace: "if (!stored.resolved || at <= 0 || at === folded.length - 1) continue;", expect: "P1: an unrepresentable stored address refuses the check" },
  { label: "M13 P2: an underscore never extends a local part", file: MATCH, find: 'run.includes("_") && EXTENDS_LOCAL.test(lead);', replace: "false;", expect: "P2: a word joined by an underscore is a different address" },
  { label: "M14 P2: any underscore extends (emphasis lost)", file: MATCH, find: 'run.includes("_") && EXTENDS_LOCAL.test(lead);', replace: 'run.includes("_");', expect: "emphasis" },
  { label: "M15 a slash extends a local part (URL paths exposed)", file: MATCH, find: "const EXTENDS_LOCAL = /[\\p{L}\\p{N}.%+'-]$/u;", replace: "const EXTENDS_LOCAL = /[\\p{L}\\p{N}.%+'/-]$/u;", expect: "a slash before the address still protects it" },
  { label: "M7 tenant predicate dropped", file: GUARD, find: ".where(eq(memberships.tenantId, tenantId))", replace: ".where(eq(memberships.userId, users.id))", expect: "the read is predicated on the membership's tenant" },
  { label: "M8 fails OPEN when the database throws", file: GUARD, find: "  } catch {\n    return { status: \"unavailable\" };\n  }", replace: "  } catch {\n    return { status: \"clear\" };\n  }", expect: "the query timeout bounds the read and refuses" },
  { label: "M8b the caller's wait is not bounded", file: GUARD, find: "const rows = await Promise.race([read, timeout]);", replace: "void timeout.catch(() => undefined); const rows = await read;", expect: "the query timeout bounds the read" },
  { label: "M8c a missing tenant passes", file: GUARD, find: '  if (!tenantId) return { status: "unavailable" };\n', replace: "", expect: "no tenant is never clear" },
  { label: "M8d no database-side statement timeout", file: GUARD, find: "      await tx.execute(sql.raw(`set local statement_timeout = ${Math.trunc(ms)}`));\n", replace: "", expect: "the database itself bounds the read" },
  { label: "M8e an unresolved text is treated as clear", file: GUARD, find: '  if (!canonical.resolved) return { status: "unavailable" };\n', replace: "", expect: "an unresolved text refuses" },
  { label: "M9 the fast path removed (every request reads)", file: GUARD, find: '  if (!canonical.text.includes("@")) return { status: "clear" };\n', replace: "", expect: "no read" },
  { label: "M10 the log line names the address count as text", file: GUARD, find: "(count=${check.count})", replace: "(count=${check.count}@)", expect: "no address in the log line" },
  { label: "K1 a correct change is accepted", file: MATCH, find: " * How many DISTINCT handed addresses occur in `text`,", replace: " * How many DISTINCT given addresses occur in `text`,", expect: null },
];

function runSuite(): { status: number | null; out: string } {
  const r = spawnSync(process.execPath, ["--import", "tsx", SUITE], { cwd: ROOT, encoding: "utf8", timeout: 120_000 });
  return { status: r.status, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

const baseline = runSuite();
assert.equal(baseline.status, 0, `the suite passes unmutated:\n${baseline.out}`);

for (const m of MUTATIONS) {
  const original = read(m.file);
  const originalSha = sha(original);
  assert.equal(original.split(m.find).length - 1, 1, `${m.label}: the find-string occurs exactly once (else the mutation would prove nothing)`);
  try {
    writeFileSync(abs(m.file), original.replace(m.find, m.replace));
    assert.notEqual(sha(read(m.file)), originalSha, `${m.label}: the mutation applied`);
    const r = runSuite();
    if (m.expect === null) {
      assert.equal(r.status, 0, `${m.label}: a correct change must pass:\n${r.out}`);
    } else {
      assert.notEqual(r.status, 0, `${m.label}: the suite must fail`);
      assert.ok(r.out.includes(m.expect), `${m.label}: must fail for the stated reason "${m.expect}", got:\n${r.out.slice(0, 1500)}`);
    }
    console.log(`bit: ${m.label}`);
  } finally {
    writeFileSync(abs(m.file), original);
    assert.equal(sha(read(m.file)), originalSha, `${m.label}: restored byte-identically`);
  }
}
console.log(`p0-identity-address-guard/bite-proofs: ${MUTATIONS.length} OK`);
