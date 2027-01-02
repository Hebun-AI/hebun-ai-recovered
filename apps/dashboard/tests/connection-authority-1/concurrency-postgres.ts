/*
 * CONNECTION-AUTHORITY-1 — two humans act on one connection at the same instant.
 *
 * Whatever order the database picks, three things must hold: a disconnected connection holds no live
 * secret, an organization has one own model key, and nothing commits after its author lost authority.
 */
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { delegateGovernanceAuthority, revokeGovernanceAuthority } from "../../src/features/governance-decision/authority-delegation.server";
import { revokeMembership } from "../../src/features/membership-lifecycle/revoke-membership.server";
import { ledger, openWorld, provider } from "../helpers/connection-authority-world";
import { disconnectProviderConnection, discardSwitchCandidate } from "../../src/features/provider-connection-lifecycle/disconnect-connection.server";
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
      check(await waitsOnLock(), true, "the disconnect waits for the reconnect that holds the row");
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
      check(attempt, "authority-unavailable", `an unreadable authority record is never read as "no Governance here, so the owner may"`);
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
    /* ── 7 · AUTHORITY AND A GRANT ARE BOTH IN FLIGHT ─────────────────────── */
    {
      const org = await w.organization(true);
      const delegate = await w.colleague(org, "member");
      const WHY = "I accept responsibility for this change of authority in the organization.";
      const delegated = async () => {
        const r = await delegateGovernanceAuthority(org.tenant, { toUserId: delegate.userId, justification: WHY }, { getDb: w.getDb });
        if (r.status !== "delegated") throw new Error(`delegation: ${JSON.stringify(r)}`);
        return (await w.client.query<{ id: string }>(
          `select id from decision_records where tenant_id=$1 and decision_type='delegate-authority' order by decided_at desc limit 1`,
          [org.tenantId])).rows[0]!.id;
      };
      type Db = ReturnType<typeof w.getDb>;
      const endings: readonly [string, (id: string, getDb: () => Db) => Promise<unknown>, () => Promise<unknown>][] = [
        ["withdrawing a delegation", async (id, getDb) => (await revokeGovernanceAuthority(org.tenant, { delegationDecisionId: id, justification: WHY }, { getDb })).status, async () => undefined],
        ["suspending the organization", async (_id, getDb) => void (await getDb().execute(sql`update companies set tenant_status='suspended' where id=${org.tenantId}`)),
          () => w.client.query(`update companies set tenant_status='active' where id=$1`, [org.tenantId])],
        ["ending the membership", async (_id, getDb) => {
          const r = await revokeMembership(org.tenant, { membershipId: delegate.membershipId, reason: WHY }, { getDb });
          if (r.status !== "revoked") throw new Error(`membership: ${JSON.stringify(r)}`);
        }, async () => undefined],
      ];
      check(await w.connect(org, "instagram"), "connected", "set-up: instagram is connected");
      const [row] = await w.connections(org.tenantId, "instagram");
      const grantAs = (whileLockedForTest?: () => Promise<void>) =>
        commitInstagramGrant(
          delegate.tenant, row!.id, { accessToken: "in-flight", expiresAt: null },
          { externalAccountId: provider.account, externalAccountLabel: "@acct", grantedScopes: ["instagram_business_basic"] },
          new Date(), { getDb: w.getDb, whileLockedForTest });
      for (const [what, end, undo] of endings) {
        /* The grant came first: the ending waits for it. */
        let id = await delegated();
        const locked = gate();
        const release = gate();
        const grant = grantAs(async () => { locked.open(); await release.opened; });
        await Promise.race([locked.opened, grant]);
        if (what !== "ending the membership") {
          const ending = end(id, w.getDb);
          check(await waitsOnLock(), true, `${what} waits while a grant is committing`);
          release.open();
          check(await grant, "connected", `the grant that came before ${what} completes`);
          await ending;
          await undo();
          if (what === "suspending the organization") await revokeGovernanceAuthority(org.tenant, { delegationDecisionId: id, justification: WHY }, { getDb: w.getDb });
          id = await delegated();
        } else {
          release.open();
          await grant;
        }
        /* The ending came first, uncommitted: the grant waits for it, then sees it. */
        const done = gate();
        const commitIt = gate();
        const held = w.getDb().transaction(async (tx) => {
          await end(id, () => tx as unknown as Db);
          done.open();
          await commitIt.opened;
        });
        await Promise.race([done.opened, held]);
        const late = grantAs();
        check(await waitsOnLock(), true, `a grant waits while ${what} is committing`);
        commitIt.open();
        await held;
        check(await late, "not-authorized", `and is refused once ${what} has committed`);
        await undo();
        if (what === "suspending the organization") await revokeGovernanceAuthority(org.tenant, { delegationDecisionId: id, justification: WHY }, { getDb: w.getDb });
      }
    }
    /* ── 8 · TWO PEOPLE SWITCH THE INSTAGRAM ACCOUNT AT ONCE ──────────────── */
    {
      const [A, B] = [provider.account, "17841400000000999"];
      for (const second of [A, B]) {
        const x = await w.organization(false);
        const y = await w.colleague(x, "owner");
        provider.account = A;
        check(await w.connect(x, "instagram"), "connected", "set-up: account A is connected");
        const [bx, by] = [await w.beginAs(x, "instagram", "?switch=1"), await w.beginAs(y, "instagram", "?switch=1")];
        provider.account = B;
        check(await w.finishAs(x, "instagram", bx.state), "connected", "the first person switches to account B");
        provider.account = second;
        check(
          await w.finishAs(y, "instagram", by.state),
          second === B ? "connected" : "record-account-changed",
          `the second person, returning with ${second === B ? "B as well" : "A"}, is told the truth`,
        );
        const live = (await w.connections(x.tenantId, "instagram")).filter((c) => c.live > 0);
        check(live.map((c) => [c.state, c.live]), [["connected", 1]], "and the connection the first person made is still there");
      }
      provider.account = A;
    }
    /*
     * The same two people, but each start made its OWN candidate, as two simultaneous clicks can. Hiding the
     * first candidate for a moment makes that deterministic.
     */
    {
      const [A, B, E] = [provider.account, "17841400000000999", "17841400000000888"];
      for (const second of [A, B, E]) {
        const x = await w.organization(false);
        const y = await w.colleague(x, "owner");
        provider.account = A;
        check(await w.connect(x, "instagram"), "connected", "set-up: account A is connected");
        const bx = await w.beginAs(x, "instagram", "?switch=1");
        const hidden = (await w.client.query<{ id: string }>(
          `update integrations set connection_state='disconnected' where tenant_id=$1 and external_account_id is null returning id`, [x.tenantId])).rows[0]!.id;
        const by = await w.beginAs(y, "instagram", "?switch=1");
        await w.client.query(`update integrations set connection_state='draft' where id=$1`, [hidden]);
        provider.account = B;
        check(await w.finishAs(x, "instagram", bx.state), "connected", "with two candidates, the first person switches to B");
        provider.account = second;
        check(
          await w.finishAs(y, "instagram", by.state),
          second === B ? "record-account-already-connected" : "record-account-changed",
          `the second person, returning with ${second === A ? "A" : second === B ? "B" : "a third account"}, is refused and told why`,
        );
        const live = (await w.connections(x.tenantId, "instagram")).filter((c) => c.live > 0);
        check(live.length, 1, "and exactly one account stays connected");
        const open = (await w.connections(x.tenantId, "instagram")).filter((c) => c.state !== "disconnected");
        check(open.length, 1, "with no empty draft left beside it, which would block publishing");
      }
      provider.account = A;
    }
    /* Two people re-pick the account they already have: nothing was replaced, and both are told so. */
    {
      const x = await w.organization(false);
      const y = await w.colleague(x, "owner");
      await w.connect(x, "instagram");
      const [bx, by] = [await w.beginAs(x, "instagram", "?switch=1"), await w.beginAs(y, "instagram", "?switch=1")];
      check(await w.finishAs(x, "instagram", bx.state), "connected", "the first person re-picks the same account");
      check(await w.finishAs(y, "instagram", by.state), "connected", "so does the second, and it is still connected");
      check((await w.connections(x.tenantId, "instagram")).filter((c) => c.live > 0).length, 1, "with one live token");
    }
    /* Two first accounts bound at the same instant, before either has committed. */
    {
      const org = await w.organization(true);
      const ids = [randomUUID(), randomUUID()];
      for (const id of ids)
        await w.client.query(
          `insert into integrations (id, tenant_id, name, provider_key, connection_state) values ($1,$2,'Instagram','instagram','draft')`, [id, org.tenantId]);
      const bind = (id: string, account: string, whileLockedForTest?: () => Promise<void>) =>
        commitInstagramGrant(org.tenant, id, { accessToken: account, expiresAt: null },
          { externalAccountId: account, externalAccountLabel: "@acct", grantedScopes: ["instagram_business_basic"] },
          new Date(), { getDb: w.getDb, whileLockedForTest });
      const locked = gate();
      const release = gate();
      const first = bind(ids[0]!, "17841400000000111", async () => { locked.open(); await release.opened; });
      await locked.opened;
      const second = bind(ids[1]!, "17841400000000222");
      check(await waitsOnLock(), true, "a second first account waits for the one being bound");
      release.open();
      check([await first, await second], ["connected", "record-account-changed"], "and is refused once that one is there");
      check((await w.connections(org.tenantId, "instagram")).filter((c) => c.live > 0).length, 1, "leaving one live token");
    }
    /* A long history of ended connections does not hide the live one. */
    {
      const org = await w.organization(true);
      await w.client.query(
        `insert into integrations (tenant_id, name, provider_key, connection_state, created_at)
         select $1, 'Instagram', 'instagram', 'disconnected', now() - interval '1 day' from generate_series(1, 200)`, [org.tenantId]);
      check(await w.connect(org, "instagram"), "connected", "set-up: connected after 200 ended connections");
      check(await w.disconnectInstagram(org), "disconnected", "the live connection is found and ended");
      check((await w.connections(org.tenantId, "instagram")).filter((c) => c.live > 0).length, 0, "leaving no live secret");
    }
    /* The narrowest window: the candidate was bound after the callback decided to discard it. */
    {
      const org = await w.organization(true);
      await w.connect(org, "instagram");
      const [row] = await w.connections(org.tenantId, "instagram");
      check(await discardSwitchCandidate(org.tenant, row!.id, { getDb: w.getDb }), { status: "refused", reason: "candidate-in-use" }, "a bound candidate cannot be discarded");
      check((await w.connections(org.tenantId, "instagram")).map((c) => [c.state, c.live]), [["connected", 1]], "and stays as it was");
    }
    /* ── 9 · A CONNECTION REFRESHED MORE THAN A HUNDRED TIMES ─────────────── */
    {
      const org = await w.organization(true);
      await w.connect(org, "instagram");
      const [row] = await w.connections(org.tenantId, "instagram");
      let last: { readonly status: string } | undefined;
      for (let i = 0; i < 101; i += 1) {
        last = await replaceCredentialFromProviderRefresh(org.tenant, { integrationId: row!.id, kind: "oauth_access", plaintext: `fresh-${i}` }, { getDb: w.getDb });
      }
      check(last?.status !== "refused", true, "set-up: the refreshes were stored");
      await w.client.query(
        `insert into integrations (tenant_id, name, provider_key, connection_state, created_at) values ($1,'Instagram','instagram','draft', now() - interval '1 day')`, [org.tenantId]);
      check(await w.connect(org, "instagram"), "connected", "an older abandoned draft does not stand in for the account");
      check(await w.connect(org, "instagram"), "connected", "a much-refreshed connection can be reconnected");
      check(await w.disconnectInstagram(org), "disconnected", "and disconnected");
      check((await w.connections(org.tenantId, "instagram")).map((c) => [c.state, c.live]), [["draft", 0], ["disconnected", 0]], "leaving no live secret");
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
