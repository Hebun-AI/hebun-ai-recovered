// LIVE-CSS-1 — does the live site serve the stylesheets of this commit?
//
//   node scripts/ci/live-css.mjs [site] [build output]     after `next build`, in apps/dashboard
//
// The public pages must link exactly the stylesheets that a clean build of the checked-out commit produced. A
// deployment that reports success can still carry an old stylesheet (2026-12-25), so the build result is no evidence.
// Reads public pages only; sends nothing. @font-face is left out: its file names change with every build.
// Exit: 0 same (or a newer commit is already on main), 1 different, 2 could not check.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const SITE = process.argv[2] ?? "https://www.hebuntech.com", BUILD = process.argv[3] ?? ".next/static";
const PAGES = ["/", "/login"];
// The domain moves to a new deployment shortly after the success report.
const WAIT_MS = Number(process.env.LIVE_CSS_WAIT_MS ?? 300_000), PAUSE_MS = Math.min(15_000, WAIT_MS / 4);

const comparable = (css) => css.replace(/@font-face\s*\{[^}]*\}/g, "").trim();
async function read(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { "cache-control": "no-cache" } });
  if (!r.ok) throw new Error(`${new URL(url).pathname} answered ${r.status}`);
  return r.text();
}

/** The stylesheets that differ from the build, as "path: first rule that no built stylesheet has". */
async function differences(built, rules) {
  const links = new Set();
  for (const page of PAGES) {
    const found = [...(await read(SITE + page)).matchAll(/\/_next\/static\/[^"'\s\\?]+\.css/g)].map((m) => m[0]);
    if (!found.length) throw new Error(`${page} links no stylesheet`);
    for (const f of found) links.add(f);
  }
  const out = [], missing = new Set([...built].filter(Boolean));
  for (const link of links) {
    const css = comparable(await read(SITE + link));
    missing.delete(css);
    if (!built.has(css)) out.push(`${link}: ${(css.split("}").find((r) => !rules.has(r)) ?? "a rule is missing or out of place").slice(0, 120)}`);
  }
  for (const css of missing) out.push(`no public page links the built stylesheet that starts with ${css.slice(0, 80)}`);
  return { out, count: links.size };
}

try {
  const files = readdirSync(BUILD, { recursive: true }).map(String).filter((f) => f.endsWith(".css"));
  const built = new Set(files.map((f) => comparable(readFileSync(path.join(BUILD, f), "utf8"))));
  if (![...built].some((c) => c.length > 0)) throw new Error("the build has no stylesheet");
  const rules = new Set([...built].flatMap((c) => c.split("}")));

  let matched = false;
  for (const end = Date.now() + WAIT_MS; ;) {
    let state;
    try { state = await differences(built, rules); } catch (e) { state = e; }
    const match = !(state instanceof Error) && !state.out.length;
    // Twice in a row: the first match may still be the previous deployment, with the same styles.
    if (match && !matched) { matched = true; await new Promise((r) => setTimeout(r, PAUSE_MS)); continue; }
    matched = match;
    if (match) { console.log(`live-css: ${state.count} live stylesheet(s) match this commit`); break; }
    if (Date.now() + PAUSE_MS < end) { await new Promise((r) => setTimeout(r, PAUSE_MS)); continue; }
    if (state instanceof Error) throw state;
    // A later merge may already be live; its own run judges it.
    const [head, main] = [["rev-parse", "HEAD"], ["ls-remote", "origin", "refs/heads/main"]].map((a) => execFileSync("git", a, { encoding: "utf8" }).slice(0, 40));
    if (/^[0-9a-f]{40}$/.test(main) && main !== head) {
      if (process.env.GITHUB_EVENT_NAME === "workflow_dispatch") throw new Error("the live site differs, and main has a newer commit: start this from main");
      console.log("live-css: main has a newer commit; its own run judges the live site"); break; }
    console.error(`live-css: the live site does NOT serve this commit's styles\n  ${state.out.join("\n  ")}\nRedeploy without the build cache, then run this workflow again.`);
    process.exitCode = 1;
    break;
  }
} catch (e) {
  console.error(`live-css: could not check: ${e instanceof Error ? e.message : e}`);
  process.exitCode = 2;
}
