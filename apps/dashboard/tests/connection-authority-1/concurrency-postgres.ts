/*
 * CONNECTION-AUTHORITY-1 — two humans act on one connection at the same instant.
 *
 * Whatever order the database picks, three things must hold: a disconnected connection holds no live
 * secret, an organization has one own model key, and nothing commits after its author lost authority.
 */
import { ledger, openWorld, provider } from "../helpers/connection-authority-world";
import { disconnectProviderConnection } from "../../src/features/provider-connection-lifecycle/disconnect-connection.server";
import { replaceCredentialFromProviderRefresh } from "../../src/features/integration-credentials/credential-repository.server";
import { commitGoogleGrant } from "../../src/features/provider-google/bind-google-grant.server";
import { commitInstagramGrant } from "../../src/features/provider-instagram/bind-instagram-grant.server";

const KEY = (n: number) => `sk-ant-api03-${String(n).padStart(4, "0")}${"x".repeat(60)}`;

function gate() {
  let open!: () => void;
  const opened = new Promise<void>((r) => (open = r));
  return { opened, open };
}

async function main(): Promise<void> {
  const w = await openWorld("hebun_connrace");
  const { check, settle } = ledger("CONNECTION-AUTHORITY-1 · concurrency");
  try {
    const waitsOnLock = async () => {
      for (let i = 0; i < 200; i += 1) {
        const n = (await w.client.query<{ n: number }>(
          `select count(*)::int n from pg_stat_activity where datname=current_database() and wait_event_type='Lock'`)).rows[0]!.n;
        if (n > 0) return true;
        await new Promise((r) => setTimeout(r, 25));
      }
      return false;
    };

    /* ── 1 · A RECONNECT IS COMMITTING WHILE SOMEONE DISCONNECTS ──────────── */
    {
      const org = await w.organization(true);
      check(await w.connect(org, "instagram"), "connected", "set-up: instagram is connected");
      const [row] = await w.connections(org.tenantId, "instagram");
      const locked = gate();
      const release = gate();
      const commit = commitInstagramGrant(
        org.tenant, row!.id, { accessToken: "late-token", expiresAt: null },
        { externalAccountId: provider.account, externalAccountLabel: "@acct", grantedScopes: ["instagram_business_basic"] },
        new Date(),
        { getDb: w.getDb, whileLockedForTest: async () => { locked.open(); await release.opened; } },
      );
      await locked.opened;
      const ending = disconnectProviderConnection(org.tenant, "instagram", { getDb: w.getDb });
      await waitsOnLock();
      release.open();
      check(await commit, "connected", "the reconnect that held the row commits");
      check((await ending).status, "hebun-access-ended", "and the disconnect behind it completes");
      check(
        (await w.connections(org.tenantId, "instagram")).map((c) => [c.state, c.live]),
        [["disconnected", 0]],
        "a disconnected connection holds no live secret",
      );
    }
    /* ── 2 · MANY RETURNS AGAINST MANY DISCONNECTS, UNSCRIPTED ────────────── */
    {
      const org = await w.organization(true);
      let leaked = 0;
      for (let round = 0; round < 12; round += 1) {
        await w.connect(org, "instagram");
        const live = (await w.connections(org.tenantId, "instagram")).find((c) => c.state !== "disconnected")!;
        await Promise.all([
          commitInstagramGrant(
            org.tenant, live.id, { accessToken: `late-${round}`, expiresAt: null },
            { externalAccountId: provider.account, externalAccountLabel: "@acct", grantedScopes: ["instagram_business_basic"] },
            new Date(), { getDb: w.getDb }),
          disconnectProviderConnection(org.tenant, "instagram", { getDb: w.getDb }),
        ]);
        leaked += (await w.connections(org.tenantId, "instagram")).filter((c) => c.state === "disconnected" && c.live > 0).length;
      }
      check(leaked, 0, "no interleaving leaves a live secret on a disconnected row");
    }
    /* ── 3 · TWO PEOPLE SAVE A MODEL KEY AT ONCE ──────────────────────────── */
    {
      const org = await w.organization(false);
      let worst = 0;
      const { saveByokKey } = await import("../../src/features/provider-anthropic/byok-key.server");
      const answers = await Promise.all([1, 2, 3].map((n) => saveByokKey(org.tenant, KEY(n), { getDb: w.getDb })));
      const rows = (await w.connections(org.tenantId, "anthropic")).filter((c) => c.state !== "disconnected");
      worst = Math.max(worst, rows.length);
      check(worst, 1, "concurrent saves leave exactly one model connection");
      check(rows.reduce((a, c) => a + c.live, 0), 1, "holding exactly one live key");
      check(answers, ["verified", "verified", "verified"], "and every save is answered truthfully");
    }
    /* ── 4 · THE DATABASE CANNOT SAY WHO HAS AUTHORITY ────────────────────── */
    {
      const org = await w.organization(true);
      const owner = await w.colleague(org, "owner");
      check(await w.connect(org, "google"), "connected", "set-up: google is connected");
      const [row] = await w.connections(org.tenantId, "google-workspace");
      await w.client.query(`alter table decision_records rename to decision_records_away`);
      const attempt = await commitGoogleGrant(
        owner.tenant, row!.id, { accessToken: "x", refreshToken: null, expiresAt: null, grantedScopes: ["openid"] },
        new Date(), { getDb: w.getDb }).catch(() => "threw");
      const begun = await w.beginAs(owner, "google");
      await w.client.query(`alter table decision_records_away rename to decision_records`);
      check(attempt === "connected", false, `an unreadable authority record is never read as "no Governance here, so the owner may" (${attempt})`);
      check(begun.verdict, "authority-unavailable", "and the start route says it could not check");
    }
    /* ── 5 · A TOKEN REFRESH MEETS A DISCONNECT ───────────────────────────── */
    {
      const org = await w.organization(true);
      let leaked = 0;
      let broke = 0;
      for (let round = 0; round < 12; round += 1) {
        await w.connect(org, "instagram");
        const live = (await w.connections(org.tenantId, "instagram")).find((c) => c.state !== "disconnected")!;
        const refresh = () =>
          replaceCredentialFromProviderRefresh(org.tenant, { integrationId: live.id, kind: "oauth_access", plaintext: `fresh-${round}` }, { getDb: w.getDb });
        const settled = await Promise.allSettled([refresh(), disconnectProviderConnection(org.tenant, "instagram", { getDb: w.getDb }), refresh()]);
        broke += settled.filter((x) => x.status === "rejected").length;
        const rows = await w.connections(org.tenantId, "instagram");
        leaked += rows.filter((c) => c.state !== "disconnected" || c.live > 0).length;
      }
      check(broke, 0, "a refresh and a disconnect never deadlock");
      check(leaked, 0, "and the disconnect always wins: ended, with no live secret");
    }
    /* ── 6 · AN AUTOMATION OUTLIVES THE AUTHORITY THAT STARTED IT ─────────── */
    {
      const org = await w.organization(false);
      check(await w.connect(org, "instagram"), "connected", "set-up: an owner connects instagram");
      const [row] = await w.connections(org.tenantId, "instagram");
      await w.colleague(org, "owner");
      await w.client.query(`update memberships set status='revoked', revoked_at=now() where id=$1`, [org.membershipId]);
      const refreshed = await replaceCredentialFromProviderRefresh(
        org.tenant, { integrationId: row!.id, kind: "oauth_access", plaintext: "fresh" }, { getDb: w.getDb });
      check(refreshed.status, "replaced", "a token refresh still works after the person who connected left");
      check(await commitInstagramGrant(
        org.tenant, row!.id, { accessToken: "late", expiresAt: null },
        { externalAccountId: provider.account, externalAccountLabel: "@acct", grantedScopes: ["instagram_business_basic"] },
        new Date(), { getDb: w.getDb }), "not-authorized", "but that person can no longer change the connection");
    }
  } finally {
    await w.close();
  }
  settle();
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
