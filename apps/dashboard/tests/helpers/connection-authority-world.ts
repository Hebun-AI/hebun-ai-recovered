/*
 * tests/helpers/connection-authority-world.ts — the REAL route handlers and server actions, a real
 * signed-in session and a real database. Only two things are stood in for: Next's request scope
 * (`next/headers`, `next/cache`) and the providers' HTTP answers.
 */
import { generateKeyPairSync, randomBytes, randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { Client } from "pg";
import { NextRequest } from "next/server";
import { createDisposablePostgresHarness } from "./disposable-postgres";
import { seedLocalIdentity } from "./r1-identity-seed";
import { seedGovernanceAuthority } from "./agent-mandate-seed";
import { hashPassword } from "../../src/features/auth-runtime/password-hash.server";
import { SESSION_COOKIE_NAME } from "../../src/features/auth-runtime/session-cookie";
import { INTEGRATION_ENCRYPTION_ENV_KEYS } from "../../src/features/secret-encryption/key-registry.server";
import type { ControlPlaneDatabase } from "../../src/db/client.server";
import type { TenantContext } from "../../src/features/auth/tenant/tenant-context";

/* ── the request scope ──────────────────────────────────────────────────── */
let jar = new Map<string, string>();
const store = {
  get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
  set: (name: string, value: string) => void jar.set(name, value),
  delete: (name: string) => void jar.delete(name),
};
function stub(id: string, exports: Record<string, unknown>): void {
  const file = require.resolve(id);
  require.cache[file] = { id: file, filename: file, loaded: true, exports } as unknown as NodeJS.Module;
}
stub("next/headers", { cookies: async () => store, headers: async () => new Map() });
stub("next/cache", { revalidatePath: () => undefined, revalidateTag: () => undefined });

/* ── the providers ──────────────────────────────────────────────────────── */
export const provider = {
  calls: [] as string[],
  /** Runs once, while a provider is answering: the window between the pre-check and the commit. */
  during: null as null | (() => Promise<void>),
  account: "17841400000000001",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

globalThis.fetch = (async (input: string | URL | Request) => {
  const url = String(input instanceof Request ? input.url : input);
  provider.calls.push(url.split("?")[0]!);
  const hook = provider.during;
  provider.during = null;
  if (hook) await hook();
  if (url.startsWith("https://oauth2.googleapis.com/token")) {
    return json({
      access_token: `g-${randomUUID()}`,
      refresh_token: `r-${randomUUID()}`,
      expires_in: 3600,
      scope: "openid https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile",
    });
  }
  if (url.startsWith("https://openidconnect.googleapis.com")) {
    return json({ sub: provider.account, email: "ops@example.test", email_verified: true });
  }
  if (url.startsWith("https://api.instagram.com/oauth/access_token")) {
    return json({ data: [{ access_token: `s-${randomUUID()}`, user_id: provider.account, permissions: "instagram_business_basic" }] });
  }
  if (url.startsWith("https://graph.instagram.com/access_token")) {
    return json({ access_token: `l-${randomUUID()}`, token_type: "bearer", expires_in: 5_184_000 });
  }
  if (url.startsWith("https://graph.instagram.com/")) {
    const me = { id: provider.account, user_id: provider.account, username: "acct", account_type: "BUSINESS" };
    return json(me);
  }
  if (url.startsWith("https://api.github.com/app/installations/")) {
    const id = Number(url.split("/").pop());
    return json({
      id,
      account: { id: 9_000_001, login: "acme-industries", type: "Organization" },
      target_type: "Organization",
      repository_selection: "selected",
      permissions: { metadata: "read", pull_requests: "read" },
      suspended_at: null,
    });
  }
  if (url.startsWith("https://api.anthropic.com/v1/models")) return json({ data: [] });
  throw new Error(`unexpected outbound call: ${url}`);
}) as typeof fetch;

/* ── configuration ──────────────────────────────────────────────────────── */
const ORIGIN = "https://hebun.example.test";
function configure(): void {
  const secret = () => randomBytes(48).toString("hex");
  Object.assign(process.env, {
    HEBUN_AUTH_ENABLED: "true",
    SUPABASE_URL: "https://identity.example.test",
    SUPABASE_ANON_KEY: "publishable-test-key",
    HEBUN_AUTH_SESSION_DIGEST_CURRENT_VERSION: "1",
    HEBUN_AUTH_SESSION_DIGEST_SECRET: secret(),
    GOOGLE_OAUTH_CLIENT_ID: "google-client",
    GOOGLE_OAUTH_CLIENT_SECRET: secret(),
    GOOGLE_OAUTH_REDIRECT_URI: `${ORIGIN}/api/integrations/google/callback`,
    HEBUN_GOOGLE_OAUTH_STATE_SECRET: secret(),
    INSTAGRAM_OAUTH_CLIENT_ID: "instagram-client",
    INSTAGRAM_OAUTH_CLIENT_SECRET: secret(),
    INSTAGRAM_OAUTH_REDIRECT_URI: `${ORIGIN}/api/integrations/instagram/callback`,
    HEBUN_INSTAGRAM_OAUTH_STATE_SECRET: secret(),
    HEBUN_GITHUB_APP_ID: "123456",
    HEBUN_GITHUB_APP_SLUG: "hebun-test",
    HEBUN_GITHUB_SETUP_URL: `${ORIGIN}/api/integrations/github/setup`,
    HEBUN_GITHUB_INSTALL_STATE_SECRET: secret(),
    HEBUN_GITHUB_APP_PRIVATE_KEY: generateKeyPairSync("rsa", { modulusLength: 2048 })
      .privateKey.export({ type: "pkcs8", format: "pem" })
      .toString(),
    [INTEGRATION_ENCRYPTION_ENV_KEYS.keys]: `k1:${randomBytes(32).toString("base64")}`,
    [INTEGRATION_ENCRYPTION_ENV_KEYS.activeKeyId]: "k1",
  });
}

export interface Person {
  readonly tenantId: string;
  readonly userId: string;
  readonly membershipId: string;
  readonly roleId: string;
  readonly authIdentityId: string;
  readonly tenant: TenantContext;
  /** This person's browser: session cookie plus whatever the routes set. */
  readonly browser: Map<string, string>;
}
export type ProviderKey = "google" | "instagram" | "github";

const PASSWORD = "correct horse battery staple 9";

export async function openWorld(prefix: string) {
  configure();
  const harness = createDisposablePostgresHarness(prefix);
  await harness.createDatabase();
  harness.migrateDatabase();
  const client = new Client({ connectionString: harness.dbUrl });
  await client.connect();

  /* Loaded only now: the stubs above must already be in place. */
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { getControlPlaneDb } = require("../../src/db/client.server") as typeof import("../../src/db/client.server");
  const { issueLocalSession } = require("../../src/features/auth-runtime/session-service.server") as typeof import("../../src/features/auth-runtime/session-service.server");
  const { getAuthEnvironment } = require("../../src/features/auth-runtime/request-session.server") as typeof import("../../src/features/auth-runtime/request-session.server");
  type Handler = (request: NextRequest) => Promise<Response>;
  const start: Record<ProviderKey, Handler> = {
    google: require("../../src/app/api/integrations/google/start/route").GET,
    instagram: require("../../src/app/api/integrations/instagram/start/route").GET,
    github: require("../../src/app/api/integrations/github/start/route").GET,
  };
  const finish: Record<ProviderKey, Handler> = {
    google: require("../../src/app/api/integrations/google/callback/route").GET,
    instagram: require("../../src/app/api/integrations/instagram/callback/route").GET,
    github: require("../../src/app/api/integrations/github/setup/route").GET,
  };
  const instagramActions = require("../../src/app/(dashboard)/integrations/instagram/actions") as typeof import("../../src/app/(dashboard)/integrations/instagram/actions");
  const anthropicActions = require("../../src/app/(dashboard)/integrations/anthropic/actions") as typeof import("../../src/app/(dashboard)/integrations/anthropic/actions");
  /* eslint-enable @typescript-eslint/no-require-imports */
  const db: ControlPlaneDatabase = getControlPlaneDb();
  const getDb = () => db;

  let n = 0;
  async function signIn(email: string, ids: Omit<Person, "tenant" | "browser">): Promise<Person> {
    const env = getAuthEnvironment();
    assert.equal(env.status, "configured", "the authentication environment is configured");
    if (env.status !== "configured") throw new Error("unreachable");
    const issued = await issueLocalSession(db, env, { email, password: PASSWORD, requestId: randomUUID() });
    assert.equal(issued.result.status, "authorized", `sign-in failed: ${JSON.stringify(issued.result)}`);
    if (issued.result.status !== "authorized") throw new Error("unreachable");
    return { ...ids, tenant: issued.result.tenantContext, browser: new Map([[SESSION_COOKIE_NAME, issued.reference]]) };
  }

  /** A new organization and the human who founded it. `governed` runs the released genesis. */
  async function organization(governed: boolean): Promise<Person> {
    n += 1;
    const email = `founder-${n}@example.test`;
    const seeded = await seedLocalIdentity(client, {
      companyName: `${prefix} ${n}`,
      companySlug: `${prefix.replace(/_/g, "-")}-${n}`,
      email,
      roleType: "owner",
      password: PASSWORD,
    });
    const ids = {
      tenantId: seeded.tenantId, userId: seeded.userId, membershipId: seeded.membershipId,
      roleId: seeded.roleId, authIdentityId: seeded.authIdentityId,
    };
    if (governed) await seedGovernanceAuthority(client, ids, { getDb }, { tag: `${prefix}-${n}` });
    return signIn(email, ids);
  }

  /** A second human in the same organization, holding `roleType`. */
  async function colleague(of: Person, roleType: "owner" | "director" | "operator" | "auditor" | "member"): Promise<Person> {
    n += 1;
    const email = `colleague-${n}@example.test`;
    const one = async (sql: string, args: unknown[]) => (await client.query<{ id: string }>(sql, args)).rows[0]!.id;
    const userId = await one(`insert into users (email, name) values ($1,$1) returning id`, [email]);
    const authIdentityId = await one(
      `insert into auth_identities (user_id, provider, issuer, subject, status, is_primary, verified_at)
       values ($1,'local','hebun-local',$2,'active',true,now()) returning id`, [userId, `local:${email}`]);
    const h = await hashPassword(PASSWORD);
    await client.query(
      `insert into auth_credentials (auth_identity_id, credential_type, algorithm, params, salt, secret_hash, status)
       values ($1,'password',$2,$3::jsonb,$4,$5,'active')`,
      [authIdentityId, h.algorithm, JSON.stringify(h.params), h.salt, h.secretHash]);
    const known = await client.query<{ id: string }>(`select id from roles where tenant_id=$1 and type=$2 limit 1`, [of.tenantId, roleType]);
    const roleId =
      known.rows[0]?.id ??
      (await one(`insert into roles (tenant_id, name, type) values ($1,$2,$3) returning id`, [of.tenantId, `${roleType}-${n}`, roleType]));
    const membershipId = await one(
      `insert into memberships (tenant_id, user_id, role_id, status) values ($1,$2,$3,'active') returning id`,
      [of.tenantId, userId, roleId]);
    return signIn(email, { tenantId: of.tenantId, userId, membershipId, roleId, authIdentityId });
  }

  function absorb(response: Response): void {
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const at = pair!.indexOf("=");
      const value = decodeURIComponent(pair!.slice(at + 1));
      if (value === "") jar.delete(pair!.slice(0, at));
      else jar.set(pair!.slice(0, at), value);
    }
  }
  /** `outcome=…` when the route sent the human back; `→host` when it sent them to a provider. */
  function verdict(response: Response): string {
    const to = new URL(response.headers.get("location")!);
    return to.searchParams.get("outcome") ?? `→${to.host}`;
  }

  async function beginAs(who: Person, p: ProviderKey, query = ""): Promise<{ verdict: string; state: string | null }> {
    jar = who.browser;
    const response = await start[p](new NextRequest(`${ORIGIN}/api/integrations/${p}/start${query}`));
    absorb(response);
    return { verdict: verdict(response), state: new URL(response.headers.get("location")!).searchParams.get("state") };
  }
  async function finishAs(who: Person, p: ProviderKey, state: string | null): Promise<string> {
    jar = who.browser;
    const query = p === "github" ? `installation_id=42000001` : `code=${randomUUID()}`;
    const response = await finish[p](
      new NextRequest(`${ORIGIN}/api/integrations/${p}/callback?${query}&state=${encodeURIComponent(state ?? "")}`),
    );
    absorb(response);
    return verdict(response);
  }
  async function connect(who: Person, p: ProviderKey, query = ""): Promise<string> {
    const begun = await beginAs(who, p, query);
    return begun.state ? finishAs(who, p, begun.state) : begun.verdict;
  }
  /** A server action always ends in Next's redirect; its target is the outcome. */
  async function act(who: Person, action: () => Promise<void>): Promise<string> {
    jar = who.browser;
    try {
      await action();
    } catch (error) {
      const digest = String((error as { digest?: unknown }).digest ?? "");
      if (!digest.startsWith("NEXT_REDIRECT")) throw error;
      const to = new URL(digest.split(";")[2]!, ORIGIN);
      return to.searchParams.get("outcome") ?? to.pathname;
    }
    throw new Error("the action did not redirect");
  }
  const saveKey = (who: Person, key: string) => {
    const form = new FormData();
    form.set("apiKey", key);
    return act(who, () => anthropicActions.saveAnthropicKeyAction(form));
  };

  /** Every connection of the tenant, with how many LIVE secrets each still holds. */
  async function connections(tenantId: string, providerKey?: string) {
    return (await client.query<{ id: string; provider: string; state: string; live: number }>(
      `select i.id, i.provider_key provider, i.connection_state state,
              (select count(*)::int from integration_credentials c
                where c.integration_id = i.id and c.revoked_at is null and c.destroyed_at is null) live
         from integrations i where i.tenant_id = $1 and ($2::text is null or i.provider_key = $2) order by i.created_at`,
      [tenantId, providerKey ?? null])).rows;
  }

  return {
    client, db, getDb, organization, colleague, beginAs, finishAs, connect, act, saveKey, connections,
    disconnectInstagram: (who: Person) => act(who, instagramActions.disconnectInstagramAction),
    revokeKey: (who: Person) => act(who, anthropicActions.revokeAnthropicKeyAction),
    stopOwnKey: (who: Person) => act(who, anthropicActions.stopUsingOwnKeyAction),
    async close() {
      await client.end();
      await harness.dropDatabase();
    },
  };
}
export type World = Awaited<ReturnType<typeof openWorld>>;

/** Collects every broken promise instead of stopping at the first, so a red run lists all gaps. */
export function ledger(title: string) {
  const broken: string[] = [];
  let held = 0;
  return {
    check(actual: unknown, expected: unknown, promise: string): void {
      try {
        assert.deepEqual(actual, expected);
        held += 1;
      } catch {
        broken.push(`${promise}\n      expected ${JSON.stringify(expected)}\n      actual   ${JSON.stringify(actual)}`);
      }
    },
    settle(): void {
      if (broken.length > 0) {
        console.error(`${title}: ${held} held, ${broken.length} BROKEN`);
        for (const b of broken) console.error(`  ✗ ${b}`);
        process.exitCode = 1;
        return;
      }
      console.log(`${title}: ${held} checks PASS`);
    },
  };
}
