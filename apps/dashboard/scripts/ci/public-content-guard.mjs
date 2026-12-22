// PUBLIC-CONTENT-GUARD-1 — refuses to publish new sensitive content. This repository is public.
//
//   node scripts/ci/public-content-guard.mjs --ci              every commit of the pull request
//   node scripts/ci/public-content-guard.mjs <rev-list args>   e.g. <sha> --not --remotes=origin
//
// It reads what each commit ADDS (lines, file names, message, author and committer address), commit by commit: a line
// that a later commit removes has still been published. Content that was already there is not judged.
// Output names the commit, file, line and rule, never the value. Exit: 0 clean, 1 findings, 2 could not check.
//
// A file that is not text (and not a picture, font or film) is a finding, "unreadable-file": it needs a person.
// Limits: patterns, not understanding. It does not read pull request text or pictures, and in
// CI the commits are already on GitHub: there it stops the merge, not the publication. No real address, host
// or account name belongs in this file.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const KEYS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bsk-ant-[\w-]{20,}/, /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\bgithub_pat_\w{40,}/, /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/, /\bAIza[\w-]{35}/,
  /\bGOCSPX-[\w-]{20,}/, /\bya29\.[\w-]{30,}/, /\bxox[abprs]-[\w-]{20,}/, /\b[sr]k_live_[A-Za-z0-9]{16,}/,
  /\bwhsec_[A-Za-z0-9]{24,}/, /\bsbp_[A-Za-z0-9]{20,}/, /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/,
  /\b(?:EAA|IGAA)[A-Za-z0-9]{60,}/, /\beyJ[\w-]{15,}\.eyJ[\w-]{15,}\.[\w-]{15,}/,
];
const DB_PASSWORD = /\b(?:postgres(?:ql)?|mysql|rediss?|mongodb(?:\+srv)?):\/\/[^:\s/"'`$<{]{0,64}:[^@\s"'`$<{]{1,200}@([A-Za-z0-9.-]{1,253})/g;
const MAIL_USER = /[\p{L}\p{N}._%+-]{1,64}$/u;
const MAIL_HOST = /^(?:[\p{L}\p{N}-]{1,63}\.){1,8}\p{L}{2,24}/u;
const FILE_ENDING = /\.(?:png|jpe?g|gif|webp|avif|svg|ico|tgz|gz|js|mjs|cjs|tsx?|jsx|css|json|ya?ml)$/i; // icon@2x.png, pkg@latest.tgz
const IPV4 = /(?<![\d.\w-])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![\d\w-]|\.\d)/g;
const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/i;
const PHONE = /(?<![\w.])(?:\+?90[ .-]?|0[ -]?)\(?5\d{2}\)?[ .-]?\d{3}[ .-]?\d{2}[ .-]?\d{2}(?!\w)/;
const IBAN = /\bTR\d{2}(?: ?\d{4}){5} ?\d{2}\b/;

const fictional = (host) => /(?:^|\.)(?:test|invalid|example|localhost)$/i.test(host) || /(?:^|\.)example\.(?:com|org|net)$/i.test(host);
const allowedMail = (whole, host) => fictional(host) || /^noreply@/i.test(whole) || /(?:^|\.)noreply\.github\.com$/i.test(host) || /^git@github\.com$/i.test(whole);
/** Addresses nobody outside a machine or a document can reach (private, loopback, link-local, CGNAT, documentation, multicast). */
function reservedIp([a, b, c]) {
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
    || (a === 100 && b >= 64 && b <= 127) || (a === 192 && b === 0) || (a === 192 && b === 88 && c === 99) || (a === 198 && (b === 18 || b === 19))
    || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113);
}

/** E-mail addresses in a text, found from each "@" outwards: linear, whatever stands around them. */
function* addresses(text) {
  for (let i = text.indexOf("@"); i >= 0; i = text.indexOf("@", i + 1)) {
    const user = MAIL_USER.exec(text.slice(Math.max(0, i - 64), i)), host = MAIL_HOST.exec(text.slice(i + 1, i + 260));
    if (user && host && !FILE_ENDING.test(host[0])) yield [`${user[0]}@${host[0]}`, host[0]];
  }
}

/** Rule names one line breaks. `where` is a path, "message", "file name" or "author or committer". */
export function rulesBroken(line, where) {
  const out = new Set();
  // Long lines in overlapping windows: the cost of a pattern stays proportional to the text.
  for (let at = 0; at === 0 || at + 512 < line.length; at += 3584) judgeWindow(line.length <= 4096 ? line : line.slice(at, at + 4096), where, out);
  return [...out];
}
function judgeWindow(line, where, out) {
  if (KEYS.some((k) => k.test(line))) out.add("secret-key");
  for (const m of line.matchAll(DB_PASSWORD)) if (!fictional(m[1]) && !/^(?:127\.0\.0\.1|localhost|host|h|db)$/.test(m[1])) out.add("database-password");
  for (const [whole, host] of addresses(line)) if (!allowedMail(whole, host)) out.add("e-mail");
  if (!/\.svg$/i.test(where)) for (const m of line.matchAll(IPV4)) {
    const o = m.slice(1, 5).map(Number);
    if (o.every((n) => n <= 255) && !reservedIp(o) && !(o[1] === 0 && o[2] === 0 && o[3] === 0)) out.add("public-ip"); // 120.0.0.0 is a browser version
  }
  if (/\bdpl_[A-Za-z0-9]{20,}/.test(line)) out.add("deployment-id");
  if ((where === "message" || /\.(?:md|mdx|txt)$/i.test(where)) && UUID.test(line)) out.add("record-id");
  if (PHONE.test(line)) out.add("phone");
  if (IBAN.test(line)) out.add("iban");
}

const run = (cwd, encoding, args) => execFileSync("git", ["-c", "core.quotepath=off", ...args], { cwd, encoding, maxBuffer: 1 << 30, stdio: ["ignore", "pipe", "pipe"] });
const git = (cwd, ...args) => run(cwd, "utf8", args);
const PICTURE = /\.(?:png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|mp4|webm|mov|mp3|wav)$/i;

/** A file git shows no lines for: UTF-16, a NUL inside, or marked `-diff`. Read whole; what is not text says so. */
function unshown(cwd, sha, path) {
  const raw = run(cwd, "buffer", ["cat-file", "blob", `${sha}:${path}`]);
  const wide = raw[0] === 0xff && raw[1] === 0xfe ? "utf-16le" : raw[0] === 0xfe && raw[1] === 0xff ? "utf-16be" : null;
  let text = raw.filter((b) => b !== 0).toString("utf8"), plain = !raw.includes(0);
  if (wide) try { text = new TextDecoder(wide, { fatal: true }).decode(raw); plain = !/[\0-\x08\x0e-\x1f]/.test(text); } catch { plain = false; }
  const lines = text.split("\n").map((l, i) => ({ path, line: i + 1, text: l }));
  if (!plain) lines.push({ path, line: 0, text: createHash("sha256").update(raw).digest("hex"), rule: "unreadable-file" }); // an exception is for this content only
  return lines;
}

/** What one commit adds: [{ path, line, text }]. In a merge, only lines that are in none of its parents. */
export function addedLines(cwd, sha) {
  const diff = git(cwd, "show", "--format=", "--cc", "-p", "-U0", "--no-color", "--no-ext-diff", "--no-textconv", "-M", "--src-prefix=a/", "--dst-prefix=b/", sha).split("\n");
  const out = [];
  let file = null, header = null, n = 0, left = 0, parents = 0;
  for (const l of diff) {
    if (parents && left > 0) { // inside a hunk: a line may look like a header, the counter knows better
      const mark = l.slice(0, parents);
      if (mark.startsWith("\\")) continue;
      if (!mark.includes("-")) { if (mark === "+".repeat(parents)) out.push({ path: file, line: n, text: l.slice(parents) }); n += 1; left -= 1; }
      continue;
    }
    const hunk = /^(@@+) .*?\+(\d+)(?:,(\d+))? @@+/.exec(l);
    if (hunk) { parents = hunk[1].length - 1; n = Number(hunk[2]); left = hunk[3] === undefined ? 1 : Number(hunk[3]); continue; }
    if (l.startsWith("diff ")) { parents = 0; left = 0; file = null; header = /^diff --(?:cc|combined) (.*)$/.exec(l)?.[1] ?? null; }
    else if (l.startsWith("+++ ")) file = l.replace(/^\+\+\+ "?(?:b\/)?/, "").replace(/"?\t?$/, "");
    else if (/^Binary files .*differ$/.test(l)) {
      if (l.endsWith(" and /dev/null differ")) continue; // deleted
      const path = / and "?b\/(.*?)"? differ$/.exec(l)?.[1] ?? header;
      if (path === null) throw new Error("a binary change without a readable name");
      if (!PICTURE.test(path)) out.push(...unshown(cwd, sha, path));
    }
  }
  return out;
}

/** Names that are new in a commit: added files and the targets of renames. In a merge, only what no parent has. */
function newNames(cwd, sha) {
  const parents = git(cwd, "show", "-s", "--format=%P", sha).trim().split(" ").filter(Boolean);
  const against = (from) => {
    const f = git(cwd, "diff-tree", "-r", "--no-commit-id", "-M", "--name-status", "--diff-filter=ACR", "-z", ...from, sha).split("\0"), names = new Set();
    for (let i = 0; i < f.length - 1; i += /^[RC]/.test(f[i]) ? 3 : 2) names.add(f[i + (/^[RC]/.test(f[i]) ? 2 : 1)]);
    return names;
  };
  const [first, ...others] = parents.length ? parents.map((p) => against([p])) : [against(["--root"])];
  return [...first].filter((n) => others.every((o) => o.has(n)));
}

export const lineSha = (s) => createHash("sha256").update(s).digest("hex");

/** A file name is printed only when it breaks no rule itself. */
const shown = (path) => rulesBroken(path, "file name").length ? "(file name withheld)" : path;

/** Findings of the commits `revs` names. `allow` holds "<rule>:<sha256 of the line>" entries. */
export function check(cwd, revs, allow = new Set()) {
  const commits = git(cwd, "rev-list", "--reverse", ...revs).split("\n").filter(Boolean);
  const found = [];
  let excepted = 0;
  const add = (sha, path, line, text, rule) => { if (allow.has(`${rule}:${lineSha(text)}`)) excepted += 1; else found.push({ commit: sha.slice(0, 10), path: shown(path), line, rule }); };
  const judge = (sha, path, line, text) => { for (const rule of rulesBroken(text, path)) add(sha, path, line, text, rule); };
  for (const sha of commits) {
    const [author, committer, ...message] = git(cwd, "show", "-s", "--format=%ae%n%ce%n%B", sha).split("\n");
    for (const who of [author, committer]) judge(sha, "author or committer", 0, who);
    message.forEach((text, i) => judge(sha, "message", i + 1, text));
    for (const name of newNames(cwd, sha)) judge(sha, "file name", 0, name);
    for (const a of addedLines(cwd, sha)) if (a.rule) add(sha, a.path, a.line, a.text, a.rule); else judge(sha, a.path, a.line, a.text);
  }
  return { commits: commits.length, found, excepted };
}

export function readAllow(file) {
  const list = JSON.parse(readFileSync(file, "utf8"));
  for (const e of list) if (!/^[0-9a-f]{64}$/.test(e.line_sha256 ?? "") || !e.rule || (e.reason ?? "").length < 20) throw new Error("an exception needs rule, line_sha256 and a reason");
  return new Set(list.map((e) => `${e.rule}:${e.line_sha256}`));
}

/** Why a check failed, without what git was asked: that can hold a file name. */
export const why = (e) => e?.spawnargs || e?.status !== undefined ? "a git command failed" : String(e?.message ?? e).split("\n")[0];

export function main(argv, cwd = process.cwd(), env = process.env) {
  try {
    const allow = readAllow(new URL("./public-content-exceptions.json", import.meta.url));
    let revs = argv;
    if (argv[0] === "--ci") {
      if (!/^[\w./-]+$/.test(env.GITHUB_BASE_REF ?? "")) throw new Error("GITHUB_BASE_REF is missing");
      if (git(cwd, "rev-parse", "--is-shallow-repository").trim() !== "false") throw new Error("shallow checkout: the commits of the pull request are not all here");
      revs = ["HEAD", "--not", `refs/remotes/origin/${env.GITHUB_BASE_REF}`];
    }
    if (revs.length === 0) throw new Error("name the commits to check, or --ci");
    const { commits, found, excepted } = check(cwd, revs, allow);
    if (argv[0] === "--ci" && commits === 0) throw new Error("no commit to check in a pull request");
    for (const f of found) console.error(`${f.commit} ${f.path}:${f.line} ${f.rule}`);
    console.log(`public-content-guard: ${commits} commit(s), ${found.length} finding(s), ${excepted} allowed by exception`);
    if (found.length) console.error("This repository is public. Remove the value from every commit named above, or record the detail in a private place.");
    return found.length ? 1 : 0;
  } catch (e) {
    console.error(`public-content-guard could not check: ${why(e)}`);
    return 2;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exit(main(process.argv.slice(2)));
