/*
 * LIVE-CSS-1 — the check that the live site serves this commit's stylesheets, and the setting that keeps production off
 * the build cache. A local server plays the live site; nothing real is read.
 */
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

const font = (n: string) => `@font-face{font-family:F;src:url(../media/${n}.woff2)}`;
const CSS = `.heby{--color-bg:#0b0d12}.row{padding:1px}`;
const page = (...names: string[]) => `<html>${names.map((n) => `<link rel="stylesheet" href="/_next/static/immutable/chunks/${n}.css"/>`).join("")}</html>`;

const root = mkdtempSync(path.join(tmpdir(), "live-css-"));
let site: Record<string, string> = {};
let hits = 0;
let later: (() => void) | null = null;
const server = createServer((req, res) => {
  if (++hits === 4) later?.();
  const body = site[req.url ?? ""];
  res.writeHead(body === undefined ? 404 : 200).end(body);
});

const check = (wait = "0", event = "deployment_status") =>
  new Promise<{ code: number; out: string }>((resolve) => {
    hits = 0;
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    execFile(process.execPath, ["scripts/ci/live-css.mjs", url, path.join(root, "static")], { env: { ...process.env, PATH: `${root}${path.delimiter}${process.env.PATH}`, LIVE_CSS_WAIT_MS: wait, GITHUB_EVENT_NAME: event }, encoding: "utf8" }, (e, stdout, stderr) =>
      resolve({ code: e ? Number(e.code) : 0, out: stdout + stderr }));
  });
/** A stand-in for git: this commit, and the commit main holds. */
const main = (sha: string) =>
  writeFileSync(path.join(root, "git"), `#!/bin/sh\ncase "$1" in rev-parse) echo ${"a".repeat(40)};; *) printf '%s\\trefs/heads/main\\n' ${sha.repeat(40)};; esac\n`, { mode: 0o755 });
const refused = async (what: string) => {
  const r = await check();
  assert.equal(r.code, 1, `${what}: ${r.out}`);
  assert.match(r.out, /does NOT serve/, what);
};

async function run(): Promise<void> {
  try {
    main("a");
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    mkdirSync(path.join(root, "static/chunks"), { recursive: true });
    writeFileSync(path.join(root, "static/chunks/local.css"), font("one") + CSS);
    const live = (css: string) => ({ "/": page("a"), "/login": page("a"), "/_next/static/immutable/chunks/a.css": css });

    site = live(font("two") + CSS);
    assert.deepEqual((await check()).code, 0, "same styles, other font file names");

    site = live(CSS.replace("#0b0d12", "#040708"));
    await refused("an old colour beside new classes, the fault of 2026-12-25");
    site = live(CSS.replace(".row{padding:1px}", ""));
    await refused("a missing rule");
    site = live(".row{padding:1px}.heby{--color-bg:#0b0d12}");
    await refused("rules in another order");
    site = { ...live(CSS), "/login": page("a", "b"), "/_next/static/immutable/chunks/b.css": ".old{}" };
    await refused("a second stylesheet that this commit does not have");

    writeFileSync(path.join(root, "static/chunks/second.css"), ".second{}");
    site = live(CSS);
    await refused("a built stylesheet that no page links");
    rmSync(path.join(root, "static/chunks/second.css"));
    later = () => { site = live(".old{}"); };
    await refused("the previous deployment matched, the new one does not");
    later = null;

    main("b");
    const moved = await check();
    assert.equal(moved.code, 0);
    assert.match(moved.out, /main has a newer commit/, "a later merge is judged by its own run, and the output says so");
    assert.equal((await check("0", "workflow_dispatch")).code, 2, "started by hand for an older commit, a difference is no pass");
    main("a");

    site = live(".old{}");
    later = () => { site = live(CSS); };
    assert.equal((await check("4000")).code, 0, "waits for the domain to move to the new deployment");
    later = null;

    site = { "/": "<html></html>", "/login": page("a") };
    const none = await check();
    assert.equal(none.code, 2, "a page without a stylesheet is not a pass");
    site = {};
    assert.equal((await check()).code, 2, "an unreachable page is not a pass");
    rmSync(path.join(root, "static/chunks/local.css"));
    site = live(CSS);
    assert.equal((await check()).code, 2, "no build, no pass");
  } finally {
    server.close();
    rmSync(root, { recursive: true, force: true });
  }

  /* The check reads public pages only, so CSS of a signed-in page would be a false alarm on every deployment. */
  const STYLES = /(?:from|import|require)\s*\(?\s*["'`][^"'`]+\.(?:css|s[ac]ss|less)["'`]|["']next\/font\//;
  for (const line of ['import "./a.css"', 'import s from "./a.module.css"', 'await import("./a.css")', 'require("x/y.scss")', 'import { Inter } from "next/font/google"']) assert.match(line, STYLES);
  const importers = readdirSync("src", { recursive: true }).map(String)
    .filter((f) => /\.[cm]?[jt]sx?$/.test(f) && STYLES.test(readFileSync(path.join("src", f), "utf8")));
  assert.deepEqual(importers, ["app/layout.tsx"], "CSS and fonts are imported by the root layout alone; otherwise teach live-css.mjs about the new page first");

  /* Only a production deployment gives up the build cache. */
  for (const [value, cached] of [["production", false], ["preview", true], ["", true]] as const) {
    const out = execFileSync(process.execPath, ["--import", "tsx", "-e", 'const m = require("./next.config.ts"); console.log((m.default ?? m).experimental.turbopackFileSystemCacheForBuild)'], { env: { ...process.env, VERCEL_ENV: value }, encoding: "utf8" });
    assert.equal(out.trim(), String(cached), `VERCEL_ENV=${value}`);
  }
  console.log("ci-quality-gates-1/live-css: ok");
}

run().catch((e) => { console.error(e); process.exit(1); });
