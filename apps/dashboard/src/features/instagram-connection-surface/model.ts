/*
 * instagram-connection-surface/model.ts — one honest sentence about Instagram.
 *
 * A PURE FOLD over what the connection authority already read. It queries nothing, imports no
 * credential authority, and cannot see a secret: `configured` arrives as a BOOLEAN the caller
 * resolved from the environment, so the App id and secret never travel into this module and cannot
 * reach a component.
 *
 * ── WHY IT MIRRORS GOOGLE'S RATHER THAN GENERALIZING IT ─────────────────────
 *
 * Google's model encodes Google's own vocabulary — identity scopes, a Drive upgrade, a refresh
 * token that may be absent. None of that is true here, and a shared model would have to carry both
 * providers' exceptions to say either one's truth. The lifecycle vocabulary being identical is not
 * an accident: it belongs to the connection authority, which both providers share and neither owns.
 */
import type { IntegrationView } from "@/features/integration-authority/contracts";
import { INSTAGRAM_PROVIDER_KEY } from "@/features/provider-instagram/contracts";

export type InstagramSurfaceState =
  | "not-configured"
  | "not-connected"
  | "unverified"
  | "connected"
  | "degraded"
  | "expired"
  | "ended";

export interface InstagramConnectionModel {
  readonly state: InstagramSurfaceState;
  /** The verified account, or null. A LABEL — the binding id is the numeric one, unshown. */
  readonly accountLabel: string | null;
  /** Exactly what Instagram said it granted. Never what Hebun requested. */
  readonly grantedScopes: readonly string[];
  readonly lastVerifiedAt: string | null;
  /** A classified reason from the verifier. Never a provider payload. */
  readonly failureReason: string | null;
  /** True only when a human may start an authorization right now. */
  readonly connectable: boolean;
  /**
   * True only when a NON-TERMINAL connection exists for this tenant to end.
   *
   * Deliberately not `!connectable`: those answer different questions and disagree in real states.
   * A `degraded` connection is not connectable (a grant already exists) AND is disconnectable (that
   * grant can be ended). An `ended` one is connectable and NOT disconnectable — the released
   * authority refuses a terminal row, so offering the control would be offering a refusal.
   */
  readonly disconnectable: boolean;
}

const NOT_CONFIGURED: InstagramConnectionModel = Object.freeze({
  state: "not-configured" as const,
  accountLabel: null,
  grantedScopes: Object.freeze([]),
  lastVerifiedAt: null,
  failureReason: null,
  connectable: false,
  disconnectable: false,
});

/** Fold the tenant's connections into one statement about Instagram. */
export function buildInstagramConnectionModel(
  connections: readonly IntegrationView[],
  configured: boolean,
): InstagramConnectionModel {
  if (!configured) return NOT_CONFIGURED;

  /*
   * ── WHICH CONNECTION THIS PAGE IS ABOUT, NOW THAT THERE CAN BE TWO ────────
   *
   * An account switch builds the replacement on a NEW row while the incumbent stays connected, so
   * during that window the tenant has two non-terminal Instagram connections. Newest-first alone
   * would then show the half-built candidate and make a working connection look like it had
   * vanished — the incumbent is still connected and still observable, and the page must say so.
   *
   * An ACCOUNT-BEARING row is one a provider has verified; an accountless one has never been
   * anything a tenant could use. So a verified connection wins over a candidate, and among equals
   * the newest still wins. Once the switch completes the old row is terminal and the replacement is
   * account-bearing, so this settles on the new one without any special case for "during a switch".
   *
   * THE PREFERENCE IS NARROW ON PURPOSE: a LIVE account-bearing row. A retired one must not win,
   * or an ordinary reconnect after a disconnect would show the old disconnected account instead of
   * the connection being built — the released newest-first answer is correct in that case and is
   * kept as the fallback.
   */
  const candidates = connections
    .filter((c) => c.providerKey === INSTAGRAM_PROVIDER_KEY)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const instagram =
    candidates.find(
      (c) =>
        c.externalAccountId !== null &&
        c.connectionState !== "disconnected" &&
        c.connectionState !== "revoked",
    ) ?? candidates[0];

  if (!instagram) return { ...NOT_CONFIGURED, state: "not-connected", connectable: true };

  const base = {
    accountLabel: instagram.externalAccountLabel,
    grantedScopes: instagram.scopes,
    lastVerifiedAt: instagram.lastVerifiedAt,
    failureReason: instagram.failureReason,
  };

  switch (instagram.connectionState) {
    case "connected":
      /*
       * LIFECYCLE AND HEALTH ARE SEPARATE, and the surface says both. A connected provider that is
       * not answering is `degraded` while the grant remains intact — the tenant is told what is
       * wrong without being told to reconnect something nobody took away.
       */
      return {
        ...base,
        state: instagram.health === "healthy" ? "connected" : "degraded",
        connectable: false,
        disconnectable: true,
      };
    case "expired":
      return { ...base, state: "expired", connectable: true, disconnectable: true };
    case "draft":
    case "unverified":
      return { ...base, state: "unverified", connectable: true, disconnectable: true };
    case "revoked":
    case "disconnected":
      /* TERMINAL. The authority refuses a second transition, so no control is offered. */
      return { ...base, state: "ended", connectable: true, disconnectable: false };
    default:
      return { ...base, state: "not-connected", connectable: true, disconnectable: false };
  }
}

/**
 * What each state means, in the words a human should read.
 *
 * NONE of these sentences promises an observation. A connected Instagram account is an account
 * Hebun CAN read, not one it is authorized to read on a schedule — that is a Governance decision
 * this surface does not make and must not imply.
 */
export const INSTAGRAM_STATE_SENTENCES: Readonly<Record<InstagramSurfaceState, string>> =
  Object.freeze({
    "not-configured":
      "This deployment has no Instagram application configured, so no authorization can be started.",
    "not-connected": "No Instagram account is connected to this organization.",
    unverified:
      "An authorization was started but Instagram has not yet confirmed an account. Nothing is connected.",
    connected:
      "Instagram confirmed this account at the last check shown below. Whether Hebun reads it is a separate authorization.",
    degraded:
      "The grant is intact but Instagram is not answering right now. Nothing was revoked and no reconnection is needed.",
    expired:
      "The grant is no longer usable. Instagram access tokens last about sixty days and this one must be re-authorized.",
    ended: "This connection was ended and Hebun no longer uses it. What Instagram reported before is kept.",
  });
