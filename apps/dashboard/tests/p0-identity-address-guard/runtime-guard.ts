/*
 * P0 — THE RUNTIME IDENTITY-ADDRESS GUARD.
 *
 * THE SUCCESS CONDITION THIS FILE PROVES:
 *   "An e-mail address of this organization's people never reaches the model provider: not in
 *    grounding, not in a projected evidence line, not in text the user typed. Case, Unicode and
 *    percent spellings do not hide it. A check that cannot run refuses. Only this organization's
 *    identities are read. A refusal charges no cap, writes no evidence, makes no network call and
 *    logs no address. Addresses that are not this organization's identities are untouched, and a
 *    fake transport is not gated."
 *
 * No database and no provider: the database is a recording fake, the provider an injected fetch.
 */
import assert from "node:assert/strict";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import {
  canonicalize,
  countAddressesIn,
  MAX_ROUNDS,
  textOf,
} from "../../src/features/auth-runtime/identity-address-match";
import {
  checkTenantIdentityAddresses,
  identityAddressRefusalLogLine,
  MAX_IDENTITY_ADDRESSES,
  type CheckIdentityAddresses,
} from "../../src/features/auth-runtime/identity-address-guard.server";
import { generateHebyModelAnswer } from "../../src/features/heby-model";
import { HEBY_MODEL_SYSTEM_INSTRUCTIONS } from "../../src/features/heby-answer/model-answer.server";
import { createLiveClaudeTransport, type FetchLike } from "../../src/features/heby-model-live/claude-http-transport.server";
import { createLiveSpendBudget } from "../../src/features/heby-model-live/live-spend-budget.server";
import { authorizedDisclosure, admittedDispatch } from "../helpers/authorized-disclosure";
import type { ClaudeTransport } from "../../src/features/heby-model/claude-transport";
import type { ModelGenerationRequest } from "../../src/features/heby-runtime";

const MEMBER = "ali.yilmaz@acme-rugs.test";
const OTHER_MEMBER = "ayşe@acme-rugs.test";
const OUTSIDER = "buyer@customer.test";

/* ── 1. THE COMPARISON: ONLY HANDED ADDRESSES, IN EVERY SPELLING. ─────────────────────────────── */
{
  const members = [MEMBER, OTHER_MEMBER];
  const hit = (text: string) => countAddressesIn(text, members);

  assert.equal(hit(`owner: ${MEMBER}`), 1, "the address as stored");
  assert.equal(hit("owner: ALI.YILMAZ@ACME-RUGS.TEST"), 1, "upper case");
  assert.equal(hit("owner: Ali.Yilmaz@Acme-Rugs.Test"), 1, "mixed case");
  assert.equal(hit("owner: ali.yilmaz＠acme-rugs.test"), 1, "fullwidth commercial at (U+FF20)");
  assert.equal(hit("owner: ali.yilmaz﹫acme-rugs.test"), 1, "small commercial at (U+FE6B)");
  assert.equal(hit("owner: ａｌｉ.yilmaz@ａｃｍｅ-rugs.test"), 1, "fullwidth letters");
  assert.equal(hit("owner: ali.yilmaz%40acme-rugs.test"), 1, "percent-encoded @");
  assert.equal(hit("owner: %61li.yilmaz%40acme-rugs.test"), 1, "percent-encoded letters");
  assert.equal(hit("owner: ali.yilmaz\\u0040acme-rugs.test"), 1, "JSON-escaped @");
  assert.equal(hit("owner: ALİ.YILMAZ@ACME-RUGS.TEST"), 1, "Turkish dotted capital İ folds to i");
  assert.equal(hit("owner: alı.yılmaz@acme-rugs.test"), 1, "Turkish dotless ı folds to i");
  assert.equal(hit("contact: AYŞE@ACME-RUGS.TEST"), 1, "a stored address with a Turkish letter, upper-cased");
  assert.equal(hit("contact: ays\u0327e@acme-rugs.test"), 1, "decomposed ş matches a composed stored ş");
  assert.equal(countAddressesIn("contact: ayşe@acme-rugs.test", ["ays\u0327e@acme-rugs.test"]), 1, "and the reverse");
  assert.equal(hit(`${MEMBER} ${MEMBER.toUpperCase()} ${OTHER_MEMBER}`), 2, "the count is of DISTINCT addresses");
  /* Codex audit, 2026-12-21 — the reproduced bypasses, now closed. */
  assert.equal(hit("owner: ali.yilmaz\u200B@acme-rugs.test"), 1, "a zero-width space before @ is dropped");
  assert.equal(hit("owner: ali\u200D.yil\u00ADmaz@acme\uFEFF-rugs.test"), 1, "zero-width joiner, soft hyphen and BOM are dropped");
  assert.equal(hit("owner: ali.yilmaz%E2%80%8B%40acme-rugs.test"), 1, "a percent-encoded zero-width space is dropped too");
  assert.equal(hit("contact: ay%C5%9Fe%40acme-rugs.test"), 1, "a UTF-8 percent run decodes as one character");
  assert.equal(hit("owner: ali.yilmaz%EF%BC%A0acme-rugs.test"), 1, "a percent-encoded fullwidth @ is recognised");
  assert.equal(hit("owner: ali.yilmaz％４０acme-rugs.test"), 1, "a fullwidth percent escape is recognised");
  assert.equal(hit("owner: ali.yilmaz%ZZ%40acme-rugs.test"), 0, "a malformed escape is left as text and never throws");
  /* Codex re-audit, 2026-12-21 — the second round of reproduced bypasses, now closed. */
  for (const filler of ["\u115F", "\u1160", "\u3164", "\uFFA0", "\u034F", "\uFE0F"]) {
    assert.equal(hit(`owner: ali.yil${filler}maz@acme-rugs.test`), 1, `a default-ignorable filler (U+${filler.codePointAt(0)!.toString(16).toUpperCase()}) is dropped`);
  }
  assert.equal(hit("owner: ali.yilmaz%4\u200B0acme-rugs.test"), 1, "an escape rebuilt by dropping an invisible is decoded");
  assert.equal(hit("owner: ali.yilmaz\\u00\u200B40acme-rugs.test"), 1, "a \\u0040 rebuilt by dropping an invisible is decoded");
  assert.equal(hit("owner: ali.yilmaz%5Cu0040acme-rugs.test"), 1, "a \\u0040 produced by percent-decoding is decoded");
  assert.equal(
    hit("owner: %FF" + [..."ali.yilmaz＠acme-rugs.test"].map((ch) => [...new TextEncoder().encode(ch)].map((b) => "%" + b.toString(16).padStart(2, "0")).join("")).join("")),
    1,
    "one malformed byte does not stop the rest of the run decoding as UTF-8",
  );
  assert.equal(hit("owner: %６１li.yilmaz@acme-rugs.test"), 1, "a fullwidth percent escape inside the local part is decoded");
  /* SUPPORTED ADDRESS FORMS — the whole stored address, whatever characters its local part holds. */
  assert.equal(countAddressesIn("cc: O'Connor@Acme-Rugs.test", ["o'connor@acme-rugs.test"]), 1, "an apostrophe in the local part");
  assert.equal(countAddressesIn("cc: \u{10428}smith@acme-rugs.test", ["\u{10428}smith@acme-rugs.test"]), 1, "a supplementary-plane letter in the local part");
  assert.equal(countAddressesIn("cc: ali_yilmaz@acme-rugs.test", ["ali_yilmaz@acme-rugs.test"]), 1, "an underscore in the local part");
  assert.equal(countAddressesIn("cc: ali.yilmaz+news@acme-rugs.test", ["ali.yilmaz+news@acme-rugs.test"]), 1, "a stored sub-address");
  assert.equal(countAddressesIn("cc: ayşe@acme-rugs.test", ["AYŞE@ACME-RUGS.TEST"]), 1, "a stored address in capitals");
  /* FALSE POSITIVES THAT MUST NOT REFUSE ORDINARY TEXT. */
  assert.equal(countAddressesIn("Will acme-rugs.test be available tomorrow?", ["will@acme-rugs.test"]), 0, "a word followed by the domain is not an address");
  assert.equal(countAddressesIn("Email will at acme-rugs.test", ["will@acme-rugs.test"]), 0, "nor is a spelled-out separator");
  assert.equal(hit("Our site acme-rugs.test lists @heby and @ali.yilmaz"), 0, "a domain and handles without the whole address");
  /* KNOWN GAPS — out of scope by design (see the module header); pinned so a change is visible. */
  assert.equal(hit("owner: ali.yilmazᎯacme-rugs.test"), 0, "KNOWN GAP: an @ look-alike no normalisation maps (U+13AF)");
  assert.equal(hit("owner: ali.yilmaz (at) acme-rugs.test"), 0, "KNOWN GAP: a spelled-out separator");
  assert.equal(hit("owner: ali.yilmaz+news@acme-rugs.test"), 0, "KNOWN GAP: a sub-address of a stored address is a different string");
  assert.equal(hit("owner: xali.yilmaz@acme-rugs.test"), 0, "the local part must start on an address boundary");
  assert.equal(hit("owner: o'ali.yilmaz@acme-rugs.test"), 0, "an apostrophe before the local part extends it: a different address");
  assert.equal(hit("owner: ali.yilmaz@acme-rugs.testing"), 0, "the domain must end on an address boundary");
  assert.equal(hit("ali.yilmaz reported that acme-rugs.test is down"), 0, "a local part and a domain apart are not an address");
  /* Codex third audit, 2026-12-21. */
  assert.equal(hit("owner: %6\u03011li.yilmaz@acme-rugs.test"), 1, "an escape exposed by dropping a combining mark is decoded (finish is inside the fixed point)");
  assert.equal(hit("owner: _ali.yilmaz@acme-rugs.test_"), 1, "Markdown emphasis around an address does not hide it");
  assert.equal(hit("owner: **ali.yilmaz@acme-rugs.test**"), 1, "nor does strong emphasis");
  assert.equal(hit("owner: `ali.yilmaz@acme-rugs.test`"), 1, "nor inline code");
  assert.equal(hit("owner: ali.yilmaz@😀😀😀acme-rugs.test"), 0, "KNOWN GAP: characters inserted between @ and the domain");
  assert.equal(hit("owner: ali.yilmaz2@acme-rugs.test"), 0, "a longer local part is a different person, not a match");
  assert.equal(hit("owner: ali.yilmaz@acme-rugs.test.example"), 0, "a longer domain is a different domain, not a match");
  assert.equal(hit("owner: ali.yilmaz@acme-rugs.test."), 1, "a sentence full stop still ends the domain");
  {
    let nested = "@";
    for (let i = 0; i <= MAX_ROUNDS; i += 1) nested = encodeURIComponent(nested);
    assert.equal(canonicalize(`ali.yilmaz${nested}acme-rugs.test`).resolved, false, "escapes nested deeper than the bound are unresolved");
    assert.equal(countAddressesIn(`ali.yilmaz${nested}acme-rugs.test`, members), "unresolved", "and an unresolved text is reported, never guessed");
  }
  assert.equal(textOf({ a: "x", b: ["y", { c: "z\\u0040w" }], n: 3 }), "x\ny\nz\\u0040w", "textOf keeps every string leaf verbatim, never JSON-escaped");

  assert.equal(hit(`reply to ${OUTSIDER}`), 0, "an address that is not a member's is not a finding");
  assert.equal(hit("ping @heby about refunds"), 0, "an @ that is not a handed address is not a finding");
  assert.equal(hit("no address here"), 0);
  /* Codex final audit, P1 (2026-12-21): a stored address is compared exactly as canonicalised, never trimmed;
   * one that has no usable canonical form makes the whole check refuse rather than skip it. */
  assert.equal(countAddressesIn("Recipient: %20@acme-rugs.test", ["%20@acme-rugs.test"]), 1, "P1: a stored address whose local part is an escape is matched as stored");
  for (const bad of ["", "   ", "not-an-address", "@acme-rugs.test", "%20@", `a${"%25".repeat(1)}${encodeURIComponent(encodeURIComponent(encodeURIComponent(encodeURIComponent("%40"))))}b.test`]) {
    assert.equal(countAddressesIn(`text with ${MEMBER}`, [MEMBER, bad]), "unresolved", `P1: an unrepresentable stored address refuses the check (${JSON.stringify(bad).slice(0, 24)})`);
  }
  /* Codex final audit, P2: an underscore glued to a word extends the local part; Markdown underscores do not. */
  assert.equal(hit("cc: buyer_ali.yilmaz@acme-rugs.test"), 0, "P2: a word joined by an underscore is a different address");
  assert.equal(hit("cc: buyer__ali.yilmaz@acme-rugs.test"), 0, "P2: and by a run of underscores");
  assert.equal(hit("cc: _ali.yilmaz@acme-rugs.test_ and __ali.yilmaz@acme-rugs.test__"), 1, "P2: emphasis underscores after a space still protect");
  assert.equal(hit("cc: x **ali.yilmaz@acme-rugs.test**"), 1, "P2: emphasis asterisks still protect");
  assert.equal(hit("see https://dir.test/people/ali.yilmaz@acme-rugs.test"), 1, "a slash before the address still protects it (URL paths)");
  assert.equal(hit("mailto:?to=ali.yilmaz@acme-rugs.test&cc=x"), 1, "query-string forms are protected");
  assert.equal(canonicalize("ŞİŞLİ").text, "sisli", "folding is total over Turkish capitals");
}

/* ── 2. THE CHECK: TENANT-SCOPED, BOUNDED, FAIL-CLOSED. ─────────────────────────────────────── */
type Row = { email: string };
function fakeDb(rows: Row[] | Error | "hang") {
  const seen: { where?: SQL; limit?: number; calls: number; executed: string[] } = { calls: 0, executed: [] };
  const chain = {
    select: () => chain,
    from: () => chain,
    innerJoin: () => chain,
    where: (w: SQL) => ((seen.where = w), chain),
    limit: (n: number) => {
      seen.calls += 1;
      seen.limit = n;
      if (rows === "hang") return new Promise(() => undefined);
      return rows instanceof Error ? Promise.reject(rows) : Promise.resolve(rows);
    },
    execute: async (q: SQL) => void seen.executed.push(new PgDialect().sqlToQuery(q).sql),
  };
  const db = { transaction: async <T>(run: (tx: typeof chain) => Promise<T>) => run(chain) };
  return { db: db as never, seen };
}
const TENANT_A = "11111111-1111-4111-8111-111111111111";
const TENANT_B = "33333333-3333-4333-8333-333333333333";

async function main(): Promise<void> {
  {
    const { db, seen } = fakeDb([{ email: MEMBER }]);
    const r = await checkTenantIdentityAddresses(TENANT_A, `owner ${MEMBER.toUpperCase()}`, { getDb: () => db, timeoutMs: 1_500 });
    assert.deepEqual(r, { status: "found", count: 1 });
    assert.deepEqual(seen.executed, ["set local statement_timeout = 1500"], "the database itself bounds the read, inside its own transaction");
    const q = new PgDialect().sqlToQuery(seen.where!);
    assert.match(q.sql, /"memberships"\."tenant_id" = \$1/, "the read is predicated on the membership's tenant");
    assert.deepEqual(q.params, [TENANT_A], "and the only parameter is the caller's tenant");
    assert.ok(!q.params.includes(TENANT_B));
    assert.equal(seen.limit, MAX_IDENTITY_ADDRESSES + 1, "bounded, with one row to detect overflow");
  }
  assert.deepEqual(await checkTenantIdentityAddresses(TENANT_A, `x ${OUTSIDER}`, { getDb: () => fakeDb([{ email: MEMBER }]).db }), { status: "clear" });
  /* Fail closed, every way. */
  assert.deepEqual(await checkTenantIdentityAddresses(undefined, "no address", { getDb: () => fakeDb([]).db }), { status: "unavailable" }, "no tenant is never clear, even for address-free text");
  assert.deepEqual(
    await checkTenantIdentityAddresses(TENANT_A, `x ${MEMBER}`, { getDb: () => fakeDb([{ email: MEMBER }, { email: "@acme-rugs.test" }]).db }),
    { status: "unavailable" },
    "P1: a stored address with no usable canonical form refuses the request (fail closed)",
  );
  assert.deepEqual(
    await checkTenantIdentityAddresses(TENANT_A, "Recipient: %20@acme-rugs.test", { getDb: () => fakeDb([{ email: "%20@acme-rugs.test" }]).db }),
    { status: "found", count: 1 },
    "P1: the reproduced bypass is now found",
  );
  {
    const { db, seen } = fakeDb([{ email: MEMBER }]);
    assert.deepEqual(await checkTenantIdentityAddresses(TENANT_A, "no address at all", { getDb: () => db }), { status: "clear" });
    assert.equal(seen.calls, 0, "a canonical text without @ cannot hold a whole address: no read");
  }
  {
    let nested = "@";
    for (let i = 0; i <= MAX_ROUNDS; i += 1) nested = encodeURIComponent(nested);
    assert.deepEqual(await checkTenantIdentityAddresses(TENANT_A, `ali.yilmaz${nested}acme-rugs.test`, { getDb: () => fakeDb([{ email: MEMBER }]).db }), { status: "unavailable" }, "an unresolved text refuses");
  }
  {
    const bounded = await Promise.race([
      checkTenantIdentityAddresses(TENANT_A, MEMBER, { getDb: () => fakeDb("hang").db, timeoutMs: 20 }),
      new Promise((resolve) => setTimeout(() => resolve("still waiting"), 1_000)),
    ]);
    assert.deepEqual(bounded, { status: "unavailable" }, "the query timeout bounds the read and refuses");
  }
  assert.deepEqual(await checkTenantIdentityAddresses(undefined, MEMBER, { getDb: () => fakeDb([]).db }), { status: "unavailable" }, "no tenant");
  assert.deepEqual(await checkTenantIdentityAddresses(TENANT_A, MEMBER, { getDb: () => null }), { status: "unavailable" }, "no database");
  assert.deepEqual(
    await checkTenantIdentityAddresses(TENANT_A, MEMBER, { getDb: () => { throw new Error("pool down"); } }),
    { status: "unavailable" },
    "the database handle throws",
  );
  assert.deepEqual(await checkTenantIdentityAddresses(TENANT_A, MEMBER, { getDb: () => fakeDb(new Error("query failed")).db }), { status: "unavailable" }, "the query fails");
  assert.deepEqual(
    await checkTenantIdentityAddresses(TENANT_A, MEMBER, { getDb: () => fakeDb(Array.from({ length: MAX_IDENTITY_ADDRESSES + 1 }, (_, i) => ({ email: `p${i}@x.test` }))).db }),
    { status: "unavailable" },
    "more people than the bound cannot be vouched for",
  );
  /* The log line carries a count, never an address. */
  for (const line of [identityAddressRefusalLogLine({ status: "found", count: 2 }), identityAddressRefusalLogLine({ status: "unavailable" })]) {
    assert.ok(!/@/.test(line), "no address in the log line");
  }

  /* ── 3. THE GATE: REAL GENERATOR, REAL LIVE TRANSPORT, INJECTED FETCH. ──────────────────────── */
  const ENV = {
    HEBUN_MODEL_CONNECTIVITY_ENABLED: "true",
    HEBUN_MODEL_PROVIDER: "claude",
    HEBUN_MODEL_ID: "claude-test-model",
    HEBUN_MODEL_CREDENTIAL: "sk-fake",
    HEBUN_MODEL_MAX_OUTPUT_TOKENS: "100",
  };
  const OK = { id: "msg_p0", model: "claude-test-model", content: [{ type: "text", text: "Answer." }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } };
  const memberCheck: CheckIdentityAddresses = async (tenantId, text) =>
    checkTenantIdentityAddresses(tenantId, text, { getDb: () => fakeDb([{ email: MEMBER }, { email: OTHER_MEMBER }]).db });

  async function send(
    request: Partial<ModelGenerationRequest>,
    over: { check?: CheckIdentityAddresses; project?: () => readonly string[]; fake?: boolean } = {},
  ) {
    let fetched = 0;
    let recorded = 0;
    let admitted = 0;
    let checkedTenant: string | undefined;
    const warnings: string[] = [];
    const fetchImpl: FetchLike = async () => ((fetched += 1), { ok: true, status: 200, json: async () => OK });
    const fake: ClaudeTransport = { send: async () => ((fetched += 1), { status: 200, body: OK }) } as unknown as ClaudeTransport;
    const warn = console.warn;
    console.warn = (line: string) => void warnings.push(String(line));
    try {
      const outcome = await generateHebyModelAnswer(
        {
          correlationId: "c",
          tenantId: TENANT_A,
          systemInstructions: HEBY_MODEL_SYSTEM_INSTRUCTIONS,
          userPrompt: "What is open?",
          evidence: [],
          modelId: "",
          maxOutputTokens: 0,
          ...request,
        } as ModelGenerationRequest,
        {
          env: ENV,
          transport: over.fake ? fake : createLiveClaudeTransport({ apiKey: "sk-fake", spendBudget: createLiveSpendBudget(9), fetchImpl }),
          disclosure: {
            tenantId: TENANT_A,
            actorUserId: "22222222-2222-4222-8222-222222222222",
            purpose: "assistance",
            dataClasses: ["conversation"],
            ...(over.project ? { optionalDataClasses: ["people"] } : {}),
          } as never,
          resolveOperatorEnabled: async () => true,
          authorizeDisclosure: authorizedDisclosure,
          recordDisclosure: async () => ((recorded += 1), true),
          admitDispatch: async (input) => ((admitted += 1), admittedDispatch(input)),
          checkIdentityAddresses: async (tenantId, text) => ((checkedTenant = tenantId), (over.check ?? memberCheck)(tenantId, text)),
          ...(over.project ? { projectAuthorizedEvidence: over.project } : {}),
        },
      );
      return { outcome, fetched, recorded, admitted, warnings, checkedTenant };
    } finally {
      console.warn = warn;
    }
  }
  const state = (o: Awaited<ReturnType<typeof generateHebyModelAnswer>>) => (o.status === "unavailable" ? o.state : o.status);

  {
    const r = await send({ evidence: [`Work "Era III" — accountable: ${MEMBER}`] });
    assert.equal(state(r.outcome), "DATA_USE_NOT_AUTHORIZED", "a member address in grounding is refused");
    assert.equal(r.fetched, 0, "and never reaches the network");
    assert.equal(r.admitted, 0, "charges no dispatch cap");
    assert.equal(r.recorded, 0, "writes no disclosure evidence");
    assert.equal(r.checkedTenant, TENANT_A, "checked against the authenticated tenant");
    assert.equal(r.warnings.length, 1);
    assert.ok(!r.warnings.some((w) => /@|acme/i.test(w)), "the warning names no address");
  }
  {
    const r = await send({ userPrompt: `Please e-mail me at ${MEMBER.toUpperCase()}` });
    assert.equal(state(r.outcome), "DATA_USE_NOT_AUTHORIZED", "no exemption for text the user typed");
    assert.equal(r.fetched, 0);
  }
  {
    const r = await send({ history: [{ role: "user", content: `I am ali.yilmaz＠acme-rugs.test` }] as never });
    assert.equal(state(r.outcome), "DATA_USE_NOT_AUTHORIZED", "history is checked, Unicode spelling included");
    assert.equal(r.fetched, 0);
  }
  {
    const r = await send({ evidence: ["people line without an address"] }, { project: () => [`people: ${OTHER_MEMBER}`] });
    assert.equal(state(r.outcome), "DATA_USE_NOT_AUTHORIZED", "the projected evidence actually sent is what is checked");
    assert.equal(r.fetched, 0);
    assert.equal(r.admitted, 0, "the projection is checked before admission");
  }
  {
    const r = await send({ userPrompt: "write to ali.yilmaz\\u0040acme-rugs.test" });
    assert.equal(state(r.outcome), "DATA_USE_NOT_AUTHORIZED", "a JSON-style escaped @ in a field is refused (no serialisation in the way)");
    assert.equal(r.fetched, 0);
  }
  {
    const r = await send({ material: ["ali.yilmaz\u200B@acme-rugs.test"] });
    assert.equal(state(r.outcome), "DATA_USE_NOT_AUTHORIZED", "material is checked, zero-width spelling included");
    assert.equal(r.fetched, 0);
  }
  {
    const r = await send({ evidence: [`Recipient on record: ${OUTSIDER}`] });
    assert.equal(r.outcome.status, "generated", "an address that is not this organization's identity is not this guard's to refuse");
    assert.equal(r.fetched, 1);
    assert.equal(r.recorded, 1);
  }
  {
    const r = await send({ evidence: ["no address"] });
    assert.equal(r.outcome.status, "generated", "an ordinary request goes");
    assert.equal(r.fetched, 1);
  }
  {
    const r = await send({ evidence: [`x ${MEMBER}`] }, { check: async () => ({ status: "unavailable" }) });
    assert.equal(state(r.outcome), "DATA_USE_NOT_AUTHORIZED", "a check that cannot run refuses");
    assert.equal(r.fetched, 0);
    assert.ok(!r.warnings.some((w) => /@/.test(w)));
  }
  {
    let called = 0;
    /* The fake's reply shape is irrelevant here; whatever it yields, the guard must not have been asked. */
    await send({ evidence: [`x ${MEMBER}`] }, { fake: true, check: async () => ((called += 1), { status: "found", count: 1 }) }).catch(() => null);
    assert.equal(called, 0, "a fake transport discloses nothing and is not gated, exactly as the released gate");
  }

  console.log("p0-identity-address-guard/runtime-guard: OK");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
