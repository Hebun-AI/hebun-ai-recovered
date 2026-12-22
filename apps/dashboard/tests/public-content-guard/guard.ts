/*
 * PUBLIC-CONTENT-GUARD-1 — the guard in real git repositories, through its real command line.
 * Sensitive-looking samples are assembled at run time, so this file does not carry any itself.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const GUARD = path.resolve("scripts/ci/public-content-guard.mjs");
const at = (a: string, b: string) => `${a}@${b}`;
const NOREPLY = at("1+dev", "users.noreply.github.com");
const REAL_MAIL = at("someone", "gmail" + ".com");
const PUBLIC_IP = ["93", "184", "216", "34"].join(".");
const DPL = "dpl_" + "Ab1".repeat(9);
const RECORD = ["3f2b8c1e", "9a4d", "4c7b", "8e21", "5d6f7a8b9c0d"].join("-");

function repo<T>(run: (r: { dir: string; git: (...a: string[]) => string; put: (f: string, s: string) => void; commit: (m?: string, env?: Record<string, string>) => string; guard: (args: string[], env?: Record<string, string>) => { code: number | null; out: string } }) => T): T {
  const dir = mkdtempSync(path.join(tmpdir(), "hebun-guard-"));
  const base = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "t", GIT_COMMITTER_NAME: "t", GIT_AUTHOR_EMAIL: NOREPLY, GIT_COMMITTER_EMAIL: NOREPLY, GITHUB_BASE_REF: "" };
  const git = (...a: string[]) => execFileSync("git", a, { cwd: dir, env: base, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (f: string, s: string) => { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), s); };
  const commit = (m = "change", env: Record<string, string> = {}) => { git("add", "-A"); execFileSync("git", ["commit", "-q", "--allow-empty", "-m", m], { cwd: dir, env: { ...base, ...env } }); return git("rev-parse", "HEAD"); };
  const guard = (args: string[], env: Record<string, string> = {}) => { const r = spawnSync(process.execPath, [GUARD, ...args], { cwd: dir, env: { ...base, ...env }, encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };
  try {
    git("init", "-q", "-b", "main");
    put("old.md", `kept from before: ${REAL_MAIL}\n`);
    commit("base");
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    return run({ dir, git, put, commit, guard });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const NEW = ["HEAD", "--not", "--remotes=origin"];

const blocked: Record<string, readonly [string, string, string]> = {
  "real e-mail": ["a.ts", `const x = "${REAL_MAIL}";`, "e-mail"],
  "e-mail in markdown italics": ["a.md", `_${REAL_MAIL}_`, "e-mail"],
  "e-mail with a suffix": ["a.md", `${REAL_MAIL}-backup`, "e-mail"],
  "e-mail on a Turkish domain": ["a.md", at("bilgi", "\u015firket" + ".com"), "e-mail"],
  "e-mail deep in a long line": ["a.min.js", `${"x".repeat(9000)} ${REAL_MAIL} ${"y".repeat(9000)}`, "e-mail"],
  "redis password without a user": ["d.ts", "redis" + "://:hunter2hunter2" + at("", "10.0.0.5") + ":6379", "database-password"],
  "phone with brackets": ["c.md", "+90 (532)" + " 123 45 67", "phone"],
  "phone with dots": ["c.md", "0532" + ".123.45.67", "phone"],
  "public address": ["infra.md", `server ${PUBLIC_IP} is up`, "public-ip"],
  "deployment": ["note.md", `live as ${DPL}`, "deployment-id"],
  "record id in a document": ["note.md", `tenant ${RECORD}`, "record-id"],
  "anthropic key": ["k.ts", "sk-ant-" + "api03-" + "aB3".repeat(12), "secret-key"],
  "github token": ["k.txt", "gh" + "p_" + "aB3".repeat(12), "secret-key"],
  "private key": ["k.pem", "-----BEGIN " + "PRIVATE KEY-----", "secret-key"],
  "database password": ["d.ts", "postgres" + "://app:hunter2hunter2" + at("", "db.prod-host.io") + "/x", "database-password"],
  "phone": ["c.md", "ara 0532" + " 123 45 67", "phone"],
  "iban": ["c.md", "TR12 " + "3456 ".repeat(5) + "78", "iban"],
};
for (const [name, [file, text, rule]] of Object.entries(blocked)) repo(({ put, commit, guard }) => {
  put(file, `first\n${text}\n`); commit();
  const r = guard(NEW);
  assert.equal(r.code, 1, `${name} is refused: ${r.out}`);
  assert.match(r.out, new RegExp(`${file.replace(".", "\\.")}:2 ${rule}`), `${name}: file, line and rule are named`);
  assert.ok(!r.out.includes(text), `${name}: the value is not printed`);
});

const allowed: Record<string, readonly [string, string]> = {
  "fictional addresses": ["a.ts", [at("a", "acme.test"), at("b", "example.com"), at("c", "x.invalid"), at("noreply", "anthropic.com"), at("git", "github.com"), NOREPLY].join(" ")],
  "private and documentation addresses": ["a.md", "127.0.0.1 10.1.2.3 192.168.0.1 172.20.0.1 203.0.113.7 198.51.100.2 100.64.0.1 0.0.0.0"],
  "file names with an at sign": ["a.md", "icon@2x.png foo@latest.tgz step@v4.yml Chrome/120.0.0.0"],
  "versions and packages": ["a.md", "next@15.1.2 node 24.16.0 1.2.3.4.5 v1.2.3.4-rc 0.5123456789 checkout@3d3c42e5aac5ba805825da76410c181273ba90b1"],
  "record id in a test": ["a.ts", RECORD],
  "loopback database": ["a.ts", "postgres" + "://u:pw" + at("", "127.0.0.1") + ":5432/x"],
  "a drawing": ["a.svg", `<path d="M ${PUBLIC_IP}"/>`],
};
for (const [name, [file, text]] of Object.entries(allowed)) repo(({ put, commit, guard }) => {
  put(file, `${text}\n`); commit();
  const r = guard(NEW);
  assert.equal(r.code, 0, `${name} passes: ${r.out}`);
});

repo(({ put, commit, guard }) => {
  put("old.md", `kept from before: ${REAL_MAIL}\nnew line\n`); commit();
  assert.equal(guard(NEW).code, 0, "content that was already public does not block new work");
});
repo(({ put, commit, guard }) => {
  put("a.md", `${REAL_MAIL}\n`); const bad = commit("one"); put("a.md", "clean\n"); commit("two");
  const r = guard(NEW);
  assert.equal(r.code, 1, "a value a later commit removed was still published");
  assert.ok(r.out.includes(bad.slice(0, 10)), "the commit that added it is named");
});
repo(({ commit, guard }) => { commit(`fix: ask ${REAL_MAIL}`); assert.match(guard(NEW).out, /message:1 e-mail/, "the commit message counts"); });
repo(({ commit, guard }) => { commit("x", { GIT_AUTHOR_EMAIL: REAL_MAIL }); assert.match(guard(NEW).out, /author or committer:0 e-mail/, "a personal author address is refused"); });
repo(({ commit, guard }) => { commit("x", { GIT_COMMITTER_EMAIL: REAL_MAIL }); assert.match(guard(NEW).out, /author or committer:0 e-mail/, "so is a personal committer address"); });
repo(({ dir, put, commit, guard }) => {
  writeFileSync(path.join(dir, "wide.csv"), Buffer.from(`\ufeffname\n${REAL_MAIL}\n`, "utf16le")); commit("utf-16");
  assert.match(guard(NEW).out, /wide\.csv:2 e-mail/, "UTF-16 text is read");
  put("odd.txt", `a\0b\n${REAL_MAIL}\n`); commit("nul");
  const r = guard(NEW); assert.match(r.out, /odd\.txt:2 e-mail/, "text around a NUL is read"); assert.match(r.out, /odd\.txt:0 unreadable-file/, "and the file is named as not plain text");
});
repo(({ put, commit, guard }) => { put(".gitattributes", "*.md -diff\n"); put("a.md", `x\n${REAL_MAIL}\n`); commit(); assert.match(guard(NEW).out, /a\.md:2 e-mail/, "an attribute cannot hide a file"); });
repo(({ dir, commit, guard }) => { writeFileSync(path.join(dir, "p.png"), Buffer.from([0x89, 0x50, 0, 1, 2])); commit(); assert.equal(guard(NEW).code, 0, "a picture passes"); writeFileSync(path.join(dir, "p.db"), Buffer.from([1, 0, 1])); commit(); assert.match(guard(NEW).out, /p\.db:0 unreadable-file/, "another binary needs a person"); });
repo(({ dir, commit, guard }) => { writeFileSync(path.join(dir, "x.bin"), Buffer.from([0xff, 0xfe, 1, 0, 0, 0xd8, 7])); commit(); assert.match(guard(NEW).out, /x\.bin:0 unreadable-file/, "a UTF-16 mark does not make a binary text"); });
repo(({ git, put, commit, guard }) => {
  git("checkout", "-q", "-b", "side"); put("side.md", "x\n"); commit("side"); git("checkout", "-q", "main"); put(`old ${REAL_MAIL}.md`, "x\n"); commit("already public");
  git("update-ref", "refs/remotes/origin/main", "HEAD"); git("checkout", "-q", "side"); git("merge", "-q", "--no-edit", "main");
  assert.equal(guard(NEW).code, 0, "merging main does not judge its file names again");
});
repo(({ dir, commit, guard }) => { writeFileSync(path.join(dir, `q"${REAL_MAIL}".db`), Buffer.from([1, 0, 1])); commit(); const r = guard(NEW); assert.notEqual(r.code, 0); assert.ok(!r.out.includes(REAL_MAIL), `a failure does not print a name: ${r.out}`); });
repo(({ put, commit, guard }) => { put(`mail ${REAL_MAIL}.md`, `${PUBLIC_IP}\n`); commit(); const r = guard(NEW); assert.match(r.out, /file name:0 e-mail/, "a file name counts"); assert.ok(!r.out.includes(REAL_MAIL), "and is not printed"); });
repo(({ git, commit, guard }) => { git("mv", "old.md", "moved name.md"); commit("move"); assert.equal(guard(NEW).code, 0, "moving an old file does not judge it again"); });
repo(({ put, commit, guard }) => { put("big.js", `${"a@".repeat(200_000)}\n${"1.".repeat(200_000)}\n${"postgres" + "://a:"}${"b".repeat(400_000)}\n`); commit(); const t = Date.now(); assert.equal(guard(NEW).code, 0); assert.ok(Date.now() - t < 5000, `long lines stay fast: ${Date.now() - t} ms`); });
repo(({ put, commit, guard }) => {
  put("a.md", `++ b/fake\n@@ -1 +1 @@\n${REAL_MAIL}\n`); commit();
  assert.match(guard(NEW).out, /a\.md:3 e-mail/, "lines that look like diff headers do not hide the next one");
});
repo(({ git, put, commit, guard }) => {
  put("both.md", "x\n"); commit("shared"); git("checkout", "-q", "-b", "side"); put("both.md", "side\n"); commit("side");
  git("checkout", "-q", "main"); put("both.md", "main\n"); commit("main");
  try { git("merge", "side"); } catch { /* the conflict is the point */ }
  put("both.md", `resolved ${REAL_MAIL}\n`); commit("merge");
  assert.match(guard(NEW).out, /both\.md:1 e-mail/, "a value written while resolving a merge is seen");
});
repo(({ put, commit, git, guard }) => {
  put("a.md", `${REAL_MAIL}\n`); commit(); git("update-ref", "refs/remotes/origin/main", "HEAD"); put("b.md", "ok\n"); commit();
  const r = guard(NEW); assert.equal(r.code, 0); assert.match(r.out, /1 commit\(s\)/, "commits that are already on the remote are not judged again");
});

repo(({ put, commit, guard }) => {
  put("a.md", `${REAL_MAIL}\n`); commit();
  assert.equal(guard(["--ci"], { GITHUB_BASE_REF: "main" }).code, 1, "CI judges the commits of the pull request");
  assert.equal(guard(["--ci"]).code, 2, "without a base it says so and does not pass");
  assert.equal(guard(["--ci"], { GITHUB_BASE_REF: "absent" }).code, 2, "an unknown base is not a pass");
  assert.equal(guard(["--ci"], { GITHUB_BASE_REF: "main; true" }).code, 2, "a strange base is refused");
  assert.equal(guard([]).code, 2, "nothing to check is not a pass");
});
repo(({ guard }) => assert.equal(guard(["--ci"], { GITHUB_BASE_REF: "main" }).code, 2, "a pull request without commits means the range is wrong"));
repo(({ dir, put, commit, guard }) => {
  put("b.md", "x\n"); commit();
  const shallow = mkdtempSync(path.join(tmpdir(), "hebun-guard-shallow-"));
  try {
    execFileSync("git", ["clone", "-q", "--depth", "1", pathToFileURL(dir).href, shallow], { stdio: "ignore" });
    const r = spawnSync(process.execPath, [GUARD, "--ci"], { cwd: shallow, env: { ...process.env, GITHUB_BASE_REF: "main" }, encoding: "utf8" });
    assert.equal(r.status, 2, "a shallow checkout cannot be judged"); assert.match(r.stderr, /shallow/);
  } finally { rmSync(shallow, { recursive: true, force: true }); }
  assert.equal(guard(NEW).code, 0);
});

async function exceptions(): Promise<void> {
  const g = await import(pathToFileURL(GUARD).href) as { check: (cwd: string, revs: string[], allow: Set<string>) => { found: unknown[]; excepted: number }; lineSha: (s: string) => string; readAllow: (f: string) => Set<string> };
  repo(({ dir, put, commit }) => {
    const line = `contact ${REAL_MAIL}`;
    put("a.md", `${line}\n`); commit();
    const once = g.check(dir, NEW, new Set([`e-mail:${g.lineSha(line)}`]));
    assert.deepEqual([once.found.length, once.excepted], [0, 1], "an exception covers its exact line and is counted");
    assert.equal(g.check(dir, NEW, new Set([`phone:${g.lineSha(line)}`])).found.length, 1, "for its own rule only");
    put("bad.json", JSON.stringify([{ rule: "e-mail", line_sha256: g.lineSha(line), reason: "because" }]));
    assert.throws(() => g.readAllow(path.join(dir, "bad.json")), /reason/, "an exception without a real reason is refused");
  });
}
exceptions().then(() => console.log(`PASS public-content-guard: ${Object.keys(blocked).length} refused, ${Object.keys(allowed).length} allowed, range, merge, message, author, CI and exception cases`));
