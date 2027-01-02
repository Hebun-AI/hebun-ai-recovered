/*
 * EXPERIENCE-2-T1A — what a customer reads and clicks is true.
 *
 * 1. Every customer menu row opens a page that reads the organization's own records.
 * 2. No page links to an address that only sends the reader back or answers "not found".
 * 3. The sentences this phase corrected do not return.
 * 4. Connection and agent wording follows the stored state.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { CUSTOMER_NAV } from "@/config/customer-nav";
import { getOperationsOverviewModel } from "@/features/operations-overview";
import { describeGoogleGrantedAccess } from "@/features/google-connection-surface/model";
import { getIntegrationsModel } from "@/features/platform-integrations";
import { connectedFixture } from "../helpers/integration-connection-fixtures";
import { INSTAGRAM_STATE_SENTENCES } from "@/features/instagram-connection-surface/model";
import {
  GOOGLE_DRIVE_FILE_SCOPE,
  GOOGLE_YOUTUBE_READONLY_SCOPE,
  GOOGLE_YOUTUBE_UPLOAD_SCOPE,
} from "@/features/provider-google/contracts";

const ROOT = path.resolve(__dirname, "../..");
const APP = path.join(ROOT, "src/app/(dashboard)");
const read = (p: string): string => readFileSync(path.join(ROOT, p), "utf8");
const code = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

/* 1 */
for (const { href } of CUSTOMER_NAV.flatMap((group) => group.items)) {
  const page = path.join(APP, href, "page.tsx");
  assert.ok(existsSync(page), `${href} has a page`);
  const source = code(readFileSync(page, "utf8"));
  assert.ok(!/permanentRedirect\(|RetiredDomainNotice|ModulePlaceholder/.test(source), `${href} is not a redirect or a placeholder`);
  /* The read is on the page, or in a server action its own component calls. */
  const mounted = [...source.matchAll(/from "@\/(components\/[^"]+)"/g)].map((m) => `src/${m[1]}.tsx`).filter((f) => existsSync(path.join(ROOT, f)));
  assert.ok(/\.server"/.test(source) || mounted.some((f) => /\/actions"/.test(read(f))), `${href} reads the organization's records`);
}

/* 2 */
const pages = (readdirSync(APP, { recursive: true }) as string[]).filter((f) => f.endsWith("page.tsx"));
const redirects = new Set(pages.filter((p) => /permanentRedirect\(/.test(code(readFileSync(path.join(APP, p), "utf8")))).map((p) => `/${path.dirname(p)}`));
for (const row of getOperationsOverviewModel().availability)
  assert.ok(!row.href || !redirects.has(row.href), `${row.area} links to ${row.href}, which sends the reader back`);

/* 3 */
const surfaces = (["src/components", "src/features", "src/app"] as const).flatMap((dir) =>
  (readdirSync(path.join(ROOT, dir), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => `${dir}/${f}`),
);
const FALSE_SENTENCES = [
  "no publishing path exists",
  "There is no publishing path",
  "Hebun has no content scheduler",
  "the cadence is a human decision",
  "no write capability exists for this provider",
  "this release reads no repository",
  "Nothing is stored and no account is bound",
  "The only control on this page that writes",
  "cannot be edited or deleted here yet",
  "editing existing Knowledge is not available",
  "No knowledge sources connected",
  "No decisions are waiting for human authority",
  "No execution has occurred",
  "Operations is read-only",
  "Global search — coming soon",
  "no longer responsible for this work\"",
];
for (const file of surfaces) {
  const source = code(read(file)).replace(/\s+/g, " ");
  for (const sentence of FALSE_SENTENCES) assert.ok(!source.includes(sentence), `${file}: "${sentence}"`);
}

/* 4 */
const granted = describeGoogleGrantedAccess([GOOGLE_DRIVE_FILE_SCOPE, GOOGLE_YOUTUBE_READONLY_SCOPE, GOOGLE_YOUTUBE_UPLOAD_SCOPE]).join(" ");
assert.match(granted, /only the files you select/);
assert.doesNotMatch(granted, /cannot describe|Identity only/, "a permission this product asks for is described");
assert.doesNotMatch(INSTAGRAM_STATE_SENTENCES.connected, /\blive\b/, "a stored check is not a live one");
for (const provider of ["google", "instagram", "github"])
  assert.match(read(`src/app/(dashboard)/integrations/${provider}/page.tsx`), /outcomeInAddress === "connected" && model\.state !== "connected"/, `${provider}: success in the address needs a stored connection`);

/* The read half of a write capability is not the capability. */
const models = (writeCapable: boolean) =>
  getIntegrationsModel(
    { status: "read", connections: [connectedFixture()] },
    {
      status: "read",
      capabilities: [
        {
          capability: "google.youtube.video.upload",
          state: "available",
          reason: null,
          sources: [{ integrationId: connectedFixture().integrationId, providerKey: "google-youtube", accountLabel: null, lastVerifiedAt: null, readAvailable: true, writeCapable }],
        },
      ],
    } as unknown as Parameters<typeof getIntegrationsModel>[1],
  ).connected[0]!;
assert.equal(models(false).capabilities[0]!.available, false, "a channel that can only be read is not shown as able to upload");
assert.match(models(true).capabilityStatement, /Publishing also needs its own request/, "a provider that can publish is not called read-only");

const card = read("src/components/agents/durable-agent-identity-card.tsx");
assert.ok(card.indexOf("answerFor === identity.agentId ? answer") < card.indexOf("ACTION_COPY[pendingAction.kind].title"), "an agent's answer is shown on that agent");
assert.match(read("src/components/agents/work-package-card.tsx"), /\{run\.mayAsk && \(left > 0 \|\| run\.paidDraftWaits\) \?/, "an agent that cannot take the work is not offered");

console.log("PASS experience-2-t1a customer surface");
