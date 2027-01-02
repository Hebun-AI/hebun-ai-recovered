/*
 * CONNECTION-AUTHORITY-1 — a new provider cannot forget the gate.
 *
 * Every module that can create, bind or end a connection, or store, replace or revoke its secret, is
 * named here with the reason it may. A new one fails until somebody decides which kind it is.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const SRC = join(process.cwd(), "src");
const SCRIPTS = "../scripts/";
const WRITERS =
  /\b(createConnection|disconnectConnection|attachCredentialToConnectionWithin|recordVerifiedConnectionWithin|recordUnverifiedProviderGrantWithin|recordVerificationFailureWithin|storeCredential|replaceCredential|replaceCredentialFromProviderRefresh|revokeCredential|destroyCredential)\b/;

/** Asks for authority inside the transaction that writes. */
const HELD = [
  "features/provider-anthropic/byok-key.server.ts",
  "features/provider-connection-lifecycle/disconnect-connection.server.ts",
  "features/provider-github/connect-installation.server.ts",
  "features/provider-google/bind-google-grant.server.ts",
  "features/provider-instagram/bind-instagram-grant.server.ts",
];
/** Creates an empty draft after asking; the commit it leads to asks again. */
const CHECKED = [
  "app/api/integrations/github/start/route.ts",
  "app/api/integrations/google/start/route.ts",
  "app/api/integrations/instagram/start/route.ts",
  /* A person at a terminal storing YouTube's read-only key. Asks first; not held in a transaction. */
  "../scripts/youtube-admission.ts",
];
/** Asks before a provider is contacted; the grant writer it calls is in HELD. */
const RETURNS = [
  "app/api/integrations/github/setup/route.ts",
  "app/api/integrations/google/callback/route.ts",
  "app/api/integrations/instagram/callback/route.ts",
];
/** The writers' own home, and re-checks of a grant a human already made. No human act passes here. */
const UNGATED = [
  "features/integration-authority/integration-repository.server.ts",
  "features/integration-credentials/credential-repository.server.ts",
  "features/provider-anthropic/verify-anthropic-key.server.ts",
  "features/provider-google/google-authorized-call.server.ts",
];

/** Code only: a comment naming a function neither writes anything nor checks anything. */
const code = (file: string) =>
  readFileSync(join(SRC, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
const files = [
  ...(readdirSync(SRC, { recursive: true }) as string[]),
  ...(readdirSync(join(SRC, SCRIPTS), { recursive: true }) as string[]).map((f) => SCRIPTS + f),
]
  .filter((f) => /\.tsx?$/.test(f))
  .map((f) => relative(SRC, join(SRC, f)))
  /* A person's own password. It has a `revokeCredential` of its own and no connection in it. */
  .filter((f) => f !== "features/auth-runtime/credential-repository.server.ts");

const found = files.filter((f) => WRITERS.test(code(f))).sort();
assert.deepEqual(
  found,
  [...HELD, ...CHECKED, ...UNGATED].sort(),
  "the modules that can change a connection are exactly the ones listed, each with its reason",
);

for (const f of HELD) {
  const held = code(f).split("holdConnectionAuthorityWithin(").length - 1;
  const transactions = code(f).split(".transaction(").length - 1;
  assert.ok(held > 0 && held === transactions, `${f}: every transaction (${transactions}) holds the authority (${held})`);
}
for (const f of [...CHECKED, ...RETURNS]) {
  const c = code(f);
  const asked = c.indexOf("await checkConnectionAuthority(");
  const act = c.search(/await (createConnection|exchangeAuthorizationCode|connectGitHubInstallation)\(/);
  assert.ok(asked > 0 && act > asked, `${f}: authority is asked before anything is written or any provider is contacted`);
  assert.match(c, /if \(authority !== "allowed"\) (return (back|outcome|done)\(authority|throw )/, `${f}: and anything but "allowed" ends the request`);
}
console.log("CONNECTION-AUTHORITY-1 · writers census PASS");
