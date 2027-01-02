/*
 * EXPERIENCE-2-T1A — the public legal pages say what the code does.
 *
 * The scopes, file types and hosts are read from the product's own contracts, so a new permission or
 * a new `api.`/`graph.` receiver turns this red until the pages name it.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  GOOGLE_DRIVE_CONTENT_SCOPE,
  GOOGLE_DRIVE_FILE_SCOPE,
  GOOGLE_DRIVE_METADATA_SCOPE,
  GOOGLE_YOUTUBE_READONLY_SCOPE,
  GOOGLE_YOUTUBE_UPLOAD_SCOPE,
} from "@/features/provider-google/contracts";

const ROOT = path.resolve(__dirname, "../..");
const read = (p: string): string => readFileSync(path.join(ROOT, p), "utf8");
/** What a reader sees: no comments, no tags, one space. */
const visible = (src: string): string =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\{"\s*"\}/g, " ")
    .replace(/&rsquo;/g, "'")
    .replace(/\s+/g, " ");

const privacy = visible(read("src/app/(public)/privacy/page.tsx"));
const terms = visible(read("src/app/(public)/terms/page.tsx"));

for (const [name, text] of [["privacy", privacy], ["terms", terms]] as const) {
  assert.doesNotMatch(text, /does not read the contents/i, `${name}: Hebun reads the contents of a selected file`);
  assert.doesNotMatch(text, /one scope only/i, `${name}: more than one Google permission is requested`);
  assert.doesNotMatch(text, /limited to read-only file/i, `${name}: the Drive integration is not metadata only`);
  assert.match(text, /reads? the contents? of (the|a) files? you (select|choose)/i, `${name}: the content read is stated`);
}

/* Every permission a page can ask for is named. The wide Drive ones are offered by no page. */
const offered = [GOOGLE_DRIVE_FILE_SCOPE, GOOGLE_YOUTUBE_READONLY_SCOPE, GOOGLE_YOUTUBE_UPLOAD_SCOPE];
for (const scope of offered) assert.ok(privacy.includes(scope.split("/").pop()!), `privacy names ${scope}`);

const googlePage = read("src/app/(dashboard)/integrations/google/page.tsx");
assert.doesNotMatch(googlePage, /GOOGLE_DRIVE_(METADATA|CONTENT)_CAPABILITY/, "no page offers a Drive-wide permission");
for (const wide of [GOOGLE_DRIVE_METADATA_SCOPE, GOOGLE_DRIVE_CONTENT_SCOPE])
  assert.ok(!privacy.includes(wide), `privacy does not claim the unoffered ${wide}`);

/* Every outside host the server calls has its company on the page. */
const RECEIVERS: Readonly<Record<string, string>> = {
  "api.anthropic.com": "Anthropic",
  "api.openai.com": "OpenAI",
  "api.higgsfield.ai": "Higgsfield",
  "api.resend.com": "Resend",
  "api.stripe.com": "Stripe",
  "api.github.com": "GitHub",
  "api.instagram.com": "Instagram",
  "graph.instagram.com": "Instagram",
};
const sources = (readdirSync(path.join(ROOT, "src"), { recursive: true }) as string[])
  .filter((f) => /\.tsx?$/.test(f))
  .map((f) => read(path.join("src", f)));
const hosts = new Set(sources.flatMap((s) => s.match(/https:\/\/(api|graph)\.[a-z.]+\.[a-z]+/g) ?? []).map((u) => u.slice(8)));
for (const host of hosts) {
  assert.ok(RECEIVERS[host], `${host} is called but has no company name here`);
  assert.ok(privacy.includes(RECEIVERS[host]!), `privacy names ${RECEIVERS[host]} (${host})`);
}

/* A disconnect is promised only where the product has one. */
const callers = (readdirSync(path.join(ROOT, "src"), { recursive: true }) as string[])
  .filter((f) => /\.tsx?$/.test(f) && /disconnectProviderConnection\(/.test(read(path.join("src", f))))
  .join(" ");
for (const provider of ["google", "github"])
  assert.ok(!callers.includes(provider), `${provider} can be disconnected now: say so on the privacy page`);
assert.match(privacy, /no disconnect control for Google, YouTube or GitHub/, "the missing control is stated");

/* Ending a connection deletes nothing today, and the page must not say otherwise. */
assert.match(privacy, /encrypted copies? .{0,80}remain/i, "privacy says the encrypted tokens remain after a disconnect");

console.log("PASS experience-2-t1a legal pages");
