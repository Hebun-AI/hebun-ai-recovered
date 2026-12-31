/*
 * CONNECTION-AUTHORITY-1 — who may connect, change or end an organization's provider connection.
 *
 * Membership of an organization is not authority over its connections. Until this phase every route
 * and action below asked only "is this a signed-in member?". Each case drives the released handler.
 */
import { ledger, openWorld, provider, type ProviderKey } from "../helpers/connection-authority-world";
import { delegateGovernanceAuthority, revokeGovernanceAuthority } from "../../src/features/governance-decision/authority-delegation.server";
import { revokeMembership } from "../../src/features/membership-lifecycle/revoke-membership.server";

const PROVIDERS: readonly ProviderKey[] = ["google", "instagram", "github"];
const HOST: Record<ProviderKey, string> = { google: "→accounts.google.com", instagram: "→www.instagram.com", github: "→github.com" };
const WHY = "I accept responsibility for this change of authority in the organization.";
const KEY = (n: number) => `sk-ant-api03-${String(n).padStart(4, "0")}${"x".repeat(60)}`;

async function main(): Promise<void> {
  const w = await openWorld("hebun_connauth");
  const { check, settle } = ledger("CONNECTION-AUTHORITY-1 · who may connect");
  try {
    const director = await w.organization(true);
    const member = await w.colleague(director, "member");
    const owner = await w.colleague(director, "owner"); /* an owner who is NOT a Governance authority */
    const delegate = await w.colleague(director, "member");
    const stranger = await w.organization(true);
    const founder = await w.organization(false); /* self-service sign-up: no Governance yet */
    const newcomer = await w.colleague(founder, "member");

    const grant = async () => {
      const r = await delegateGovernanceAuthority(director.tenant, { toUserId: delegate.userId, justification: WHY }, { getDb: w.getDb });
      if (r.status !== "delegated") throw new Error(`delegation: ${JSON.stringify(r)}`);
      const row = await w.client.query<{ id: string }>(
        `select id from decision_records where tenant_id=$1 and decision_type='delegate-authority' and subject_id=$2 order by decided_at desc limit 1`,
        [director.tenantId, delegate.userId]);
      return row.rows[0]!.id;
    };
    const withdraw = async (id: string) => {
      const r = await revokeGovernanceAuthority(director.tenant, { delegationDecisionId: id, justification: WHY }, { getDb: w.getDb });
      if (r.status !== "revoked") throw new Error(`revocation: ${JSON.stringify(r)}`);
    };

    /* ── 1 · STARTING ─────────────────────────────────────────────────────── */
    for (const p of PROVIDERS) {
      for (const [who, person] of [["a plain member", member], ["an owner without Governance authority", owner], ["a plain member of an ungoverned organization", newcomer]] as const) {
        const begun = await w.beginAs(person, p);
        check(begun.verdict, "not-authorized", `${p} start: ${who} is refused`);
      }
    }
    check(await w.connections(director.tenantId), [], "a refused start leaves no draft connection behind");
    check(await w.connections(founder.tenantId), [], "nor in an ungoverned organization");

    /* ── 2 · AUTHORITY LOST BETWEEN START AND RETURN ──────────────────────── */
    for (const p of PROVIDERS) {
      const id = await grant();
      const begun = await w.beginAs(delegate, p);
      check(begun.verdict, HOST[p], `${p} start: a delegated authority is sent to the provider`);
      await withdraw(id);
      provider.calls.length = 0;
      check(await w.finishAs(delegate, p, begun.state), "not-authorized", `${p} return: a withdrawn delegation is refused`);
      check(provider.calls, [], `${p} return: the provider is not asked on behalf of someone without authority`);
    }
    /* ── 3 · AUTHORITY LOST WHILE THE PROVIDER IS ANSWERING ───────────────── */
    for (const p of PROVIDERS) {
      const id = await grant();
      const begun = await w.beginAs(delegate, p);
      provider.during = () => withdraw(id);
      check(await w.finishAs(delegate, p, begun.state), "not-authorized", `${p} return: a delegation withdrawn mid-exchange is refused at the commit`);
    }
    check(
      (await w.connections(director.tenantId)).filter((c) => c.live > 0 || c.state === "connected"),
      [],
      "no credential and no connected row came out of any refused return",
    );

    /* The same two windows for an owner of an ungoverned organization who stops being one. */
    const setRole = (roleId: string) => w.client.query(`update memberships set role_id=$2 where id=$1`, [founder.membershipId, roleId]);
    {
      const begun = await w.beginAs(founder, "instagram");
      check(begun.verdict, HOST.instagram, "ungoverned organization: its owner may start");
      await setRole(newcomer.roleId);
      check(await w.finishAs(founder, "instagram", begun.state), "not-authorized", "ungoverned organization: a demoted owner is refused on return");
      await setRole(founder.roleId);
    }
    /* A removed member's session is already dead; a context resolved a moment earlier must be too. */
    {
      const leaver = await w.colleague(founder, "owner");
      const begun = await w.beginAs(leaver, "google");
      provider.during = async () => {
        const r = await revokeMembership(founder.tenant, { membershipId: leaver.membershipId } as never, { getDb: w.getDb } as never).catch(() => null);
        if (r?.status !== "revoked") {
          await w.client.query(`update memberships set status='revoked', revoked_at=now() where id=$1`, [leaver.membershipId]);
        }
      };
      check(await w.finishAs(leaver, "google", begun.state), "not-authorized", "google return: a membership ended mid-exchange is refused at the commit");
      check((await w.connections(founder.tenantId, "google-workspace")).filter((c) => c.live > 0), [], "and stores nothing");
    }

    /* ── 4 · THOSE WHO MAY, STILL CAN ─────────────────────────────────────── */
    for (const p of PROVIDERS) {
      check(await w.connect(director, p), "connected", `${p}: the Governance authority connects`);
      check(await w.connect(director, p), "connected", `${p}: and reconnects the same account`);
      check(await w.connect(founder, p), "connected", `${p}: the owner of an ungoverned organization connects`);
    }

    /* ── 5 · ANOTHER ORGANIZATION ─────────────────────────────────────────── */
    for (const p of PROVIDERS) {
      const begun = await w.beginAs(director, p);
      const borrowed = new Map(director.browser);
      for (const [k, v] of borrowed) if (!stranger.browser.has(k)) stranger.browser.set(k, v);
      const answer = await w.finishAs(stranger, p, begun.state);
      check(["invalid-state", "invalid-request"].includes(answer), true, `${p} return: another organization's authority cannot finish this one (${answer})`);
    }
    check(await w.connections(stranger.tenantId), [], "and holds nothing afterwards");

    /* ── 6 · ENDING ───────────────────────────────────────────────────────── */
    check(await w.disconnectInstagram(member), "disconnect-not-authorized", "instagram disconnect: a plain member is refused");
    check(
      (await w.connections(director.tenantId, "instagram")).filter((c) => c.state === "connected").map((c) => c.live),
      [1],
      "and the working connection keeps its credential",
    );
    check(await w.disconnectInstagram(stranger), "disconnect-nothing-to-do", "instagram disconnect: another organization reaches only its own");
    check(await w.disconnectInstagram(director), "disconnected", "instagram disconnect: the authority ends it");
    check((await w.connections(director.tenantId, "instagram")).reduce((a, c) => a + c.live, 0), 0, "and no live credential remains");

    /* ── 7 · THE ORGANIZATION'S OWN MODEL KEY ─────────────────────────────── */
    provider.calls.length = 0;
    check(await w.saveKey(member, KEY(1)), "not-authorized", "anthropic save: a plain member is refused");
    check(provider.calls, [], "and the key is not sent anywhere");
    check(await w.saveKey(director, KEY(2)), "verified", "anthropic save: the authority stores a key");
    check(await w.saveKey(member, KEY(3)), "not-authorized", "anthropic change: a plain member cannot swap the key");
    check(await w.revokeKey(member), "not-authorized", "anthropic revoke: a plain member is refused");
    check(await w.stopOwnKey(member), "not-authorized", "anthropic stop: a plain member is refused");
    check((await w.connections(director.tenantId, "anthropic")).map((c) => [c.state, c.live]), [["connected", 1]], "and the key in use is untouched");
    check(await w.saveKey(founder, KEY(4)), "verified", "anthropic save: the owner of an ungoverned organization stores a key");
    check(await w.revokeKey(director), "revoked", "anthropic revoke: the authority revokes it");

    /* ── 8 · A SUSPENDED ORGANIZATION ─────────────────────────────────────── */
    {
      const begun = await w.beginAs(founder, "google");
      provider.during = async () => void (await w.client.query(`update companies set tenant_status='suspended' where id=$1`, [founder.tenantId]));
      check(await w.finishAs(founder, "google", begun.state), "not-authorized", "a suspension mid-exchange stops the commit");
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
