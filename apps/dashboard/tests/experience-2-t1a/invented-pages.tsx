/*
 * EXPERIENCE-2-T1A — a real organization cannot open a page of invented records.
 *
 * Behaviour first: the layout is called in both environments. Then a census: every page that reaches
 * an invented source sits under a layout that withholds it, or asks the gate itself.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import InventedPageLayout from "@/features/mock-surface-gating/invented-page-layout";

const ROOT = path.resolve(__dirname, "../..");
const APP = path.join(ROOT, "src/app/(dashboard)");
const read = (p: string): string => readFileSync(p, "utf8");

assert.equal(InventedPageLayout({ children: "x" }), "x", "the demo shell keeps its pages");
process.env.DATABASE_URL = "postgresql://nobody@127.0.0.1:1/none";
assert.throws(
  () => InventedPageLayout({ children: "x" }),
  (e: unknown) => /404|NOT_FOUND/.test(String((e as { digest?: string }).digest)),
  "with an organization store configured the address answers not found",
);
delete process.env.DATABASE_URL;

/* Invented sources, by module. */
const INVENTED =
  /from "@\/features\/((finance|hr|legal|director|architecture)\/mock|registries(\/records)?|memory-crud[^"]*|reasoning|providers[^"]*|enterprise-projection-providers)"/;
const withholds = (src: string): boolean =>
  src.includes("mock-surface-gating/invented-page-layout") || (src.includes("RetiredDomainNotice") && !src.includes("children"));
const pages = (readdirSync(APP, { recursive: true }) as string[]).filter((f) => f.endsWith("page.tsx"));
let withheld = 0;
const open: string[] = [];
for (const page of pages) {
  const source = read(path.join(APP, page));
  let covered = source.includes("organizationalDemoDataPermitted()");
  for (let dir = path.dirname(page); dir !== "."; dir = path.dirname(dir)) {
    const layout = path.join(APP, dir, "layout.tsx");
    if (existsSync(layout) && withholds(read(layout))) covered = true;
  }
  if (covered) withheld++;
  else if (INVENTED.test(source)) open.push(page);
}
assert.deepEqual(open, [], "pages that reach an invented source without asking the gate");
assert.ok(withheld >= 50, `the census found only ${withheld} withheld pages`);

/* The unbuilt-module page never sends anybody to the invented dashboard. */
assert.ok(!read(path.join(ROOT, "src/components/layout/module-placeholder.tsx")).includes('"/dashboard"'));

console.log(`PASS experience-2-t1a invented pages (${withheld} withheld)`);
