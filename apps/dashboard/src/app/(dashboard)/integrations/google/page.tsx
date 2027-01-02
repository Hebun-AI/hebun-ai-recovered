/*
 * Integrations · Google — the narrow surface INT-3 owns.
 *
 * A SEPARATE PAGE, deliberately. `/integrations` is a released read-only surface whose whole
 * contract is "nothing is connected, no connect control", and whose model reads the offline
 * provider-matrix simulation. Bolting a real Connect button onto it would mix a simulation
 * catalog with the real connection authority on one screen, and would break a released pin that
 * exists for a good reason. This page reads the real authority and says only what it knows.
 *
 * NO NAVIGATION ENTRY IS ADDED. Navigation is a concurrent workstream this phase must not touch,
 * so the surface is reachable by URL. Recorded as debt rather than solved by editing a shell file.
 */
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { resolveTenantContext } from "@/features/auth-runtime/request-session.server";
import { checkConnectionAuthority } from "@/features/integration-authority/connection-authority.server";
import { CONNECTION_AUTHORITY_SENTENCES, CONNECTION_CONTROLS_WITHHELD } from "@/features/integration-authority/connection-authority-copy";
import { listConnections } from "@/features/integration-authority/integration-repository.server";
import { isGoogleOAuthConfigured } from "@/features/provider-google/google-environment.server";
import {
  GOOGLE_DRIVE_FILE_CAPABILITY,
  GOOGLE_DRIVE_FILE_SCOPE,
  GOOGLE_YOUTUBE_CHANNEL_IDENTITY_CAPABILITY,
  GOOGLE_YOUTUBE_PROVIDER_KEY,
  GOOGLE_YOUTUBE_READONLY_SCOPE,
  GOOGLE_YOUTUBE_UPLOAD_SCOPE,
  GOOGLE_YOUTUBE_VIDEO_UPLOAD_CAPABILITY,
} from "@/features/provider-google/contracts";
import { YouTubeChannelIdentity } from "./youtube-channel-identity";
import {
  buildGoogleConnectionModel,
  GOOGLE_STATE_SENTENCES,
  describeGoogleGrantedAccess,
} from "@/features/google-connection-surface/model";

export const metadata = { title: "Google — Integrations — Hebun AI" };
export const dynamic = "force-dynamic";

/** Outcomes the callback may hand back. Anything unrecognized is shown as a plain refusal. */
const OUTCOMES: Readonly<Record<string, string>> = Object.freeze({
  ...CONNECTION_AUTHORITY_SENTENCES,
  connected: "Google confirmed the account.",
  declined: "The authorization was declined at Google. Nothing was stored.",
  "invalid-state": "That authorization could not be matched to this session, so it was refused.",
  "insufficient-scope":
    "Google granted less access than identity verification needs, so nothing was connected.",
  "not-configured": "Google is not configured for this deployment.",
  "not-authenticated": "The session ended before the authorization came back.",
});

export default async function GoogleIntegrationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const outcomeInAddress = typeof params.outcome === "string" ? params.outcome : null;

  const tenant = await resolveTenantContext();
  /* What to offer. The routes ask again; hiding a link protects nothing. */
  const authority = await checkConnectionAuthority(tenant);
  const mayConnect = authority === "allowed";
  const configured = isGoogleOAuthConfigured();
  const listing = tenant ? await listConnections(tenant) : null;
  const connections = listing?.status === "read" ? listing.connections : [];
  const model = buildGoogleConnectionModel(connections, configured);
  /*
   * GOOGLE-CAPABILITY-SCOPE-REPAIR-1 · THE YOUTUBE CONNECTION IS ITS OWN GRANT. Google refused one
   * request carrying Drive and YouTube, so YouTube lives on `google-youtube`: its own state, its own
   * account and its own granted scopes, never inferred from the Workspace connection above.
   */
  const youtube = buildGoogleConnectionModel(connections, configured, GOOGLE_YOUTUBE_PROVIDER_KEY);
  const youtubeLive = youtube.state === "connected" || youtube.state === "degraded";
  /* The address can be kept or shared. Success is repeated only while a stored connection still says so. */
  const outcomeParam =
    outcomeInAddress === "connected" && model.state !== "connected" && youtube.state !== "connected" ? null : outcomeInAddress;

  return (
    <>
      <PageHeader
        title="Google"
        context="The Google account this organization connected, and exactly what Google granted."
      />

      <section className="space-y-4 text-sm">
        {outcomeParam ? (
          <p className="rounded-md border border-[var(--line)] px-4 py-3">
            {OUTCOMES[outcomeParam] ??
              `The last authorization attempt did not complete (${outcomeParam}).`}
          </p>
        ) : null}

        <div className="rounded-md border border-[var(--line)] px-4 py-4 space-y-3">
          <p className="font-semibold">Google Workspace</p>
          <p>{GOOGLE_STATE_SENTENCES[model.state]}</p>

          {/*
            * The lifecycle sentence above says whether Google confirmed the account. What that
            * account may be used for is a different fact with a different source, so it is derived
            * from `grantedScopes` rather than from the state the sentence is keyed by.
            */}
          {model.grantedScopes.length > 0
            ? describeGoogleGrantedAccess(model.grantedScopes).map((line) => (
                <p key={line}>{line}</p>
              ))
            : null}

          {model.accountLabel ? (
            <p>
              Account: <span className="font-medium">{model.accountLabel}</span>
            </p>
          ) : null}

          {model.lastVerifiedAt ? <p>Last verified: {model.lastVerifiedAt}</p> : null}

          {model.grantedScopes.length > 0 ? (
            <div>
              <p>Access Google granted:</p>
              <ul className="mt-1 space-y-0.5">
                {model.grantedScopes.map((scope) => (
                  <li key={scope} className="font-mono text-xs">
                    {scope}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {model.failureReason ? <p>Last failure: {model.failureReason}</p> : null}

          {/*
            MEDIA-SUPPLIED — the per-file permission, as its OWN opt-in. Connecting Google grants
            identity only; this asks for `drive.file` and nothing wider, through the released
            capability route. Offered only on a live connection that does not already hold it.
          */}
          {mayConnect &&
          (model.state === "connected" || model.state === "degraded") &&
          !model.grantedScopes.includes(GOOGLE_DRIVE_FILE_SCOPE) ? (
            <div className="space-y-1">
              <p>
                <Link
                  href={`/api/integrations/google/start?capability=${encodeURIComponent(GOOGLE_DRIVE_FILE_CAPABILITY)}`}
                  prefetch={false}
                  className="underline underline-offset-4"
                >
                  Grant access to files you choose
                </Link>
              </p>
              <p className="text-xs">
                Hebun will be able to open only the individual Drive files you select for it in
                Google&apos;s chooser — never the rest of your Drive.
              </p>
            </div>
          ) : null}

          {/*
            YOUTUBE-WRITE-1 — read-only YouTube channel identity, as its OWN opt-in, on its OWN
            connection (GOOGLE-CAPABILITY-SCOPE-REPAIR-1). It asks for identity + `youtube.readonly`
            and nothing wider, through the released capability route. Once granted, one explicit
            click reads which channel(s) the grant stands for. No upload.
          */}
          {youtube.state !== "not-configured" ? (
            <p>
              YouTube connection: {GOOGLE_STATE_SENTENCES[youtube.state]}
              {youtube.accountLabel ? ` Account: ${youtube.accountLabel}.` : ""}
              {youtube.grantedScopes.length > 0 ? ` Granted: ${youtube.grantedScopes.join(" ")}` : ""}
            </p>
          ) : null}
          {mayConnect && configured && !(youtubeLive && youtube.grantedScopes.includes(GOOGLE_YOUTUBE_READONLY_SCOPE)) ? (
            <div className="space-y-1">
              <p>
                <Link
                  href={`/api/integrations/google/start?capability=${encodeURIComponent(GOOGLE_YOUTUBE_CHANNEL_IDENTITY_CAPABILITY)}`}
                  prefetch={false}
                  className="underline underline-offset-4"
                >
                  Grant read-only YouTube channel identity
                </Link>
              </p>
              <p className="text-xs">
                Hebun will be able to see which YouTube channel this Google account stands for — read
                only. It cannot upload, edit or delete anything on YouTube.
              </p>
            </div>
          ) : null}
          {youtubeLive && youtube.grantedScopes.includes(GOOGLE_YOUTUBE_READONLY_SCOPE) ? (
            <YouTubeChannelIdentity />
          ) : null}
          {/*
            YOUTUBE-WRITE-2 — the upload permission, as its OWN opt-in on the YouTube connection. It
            asks for identity + `youtube.readonly` + `youtube.upload` (same family; never Drive).
            Granting it uploads nothing: every upload is a separate Governance decision and permit.
          */}
          {mayConnect &&
          youtubeLive &&
          youtube.grantedScopes.includes(GOOGLE_YOUTUBE_READONLY_SCOPE) &&
          !youtube.grantedScopes.includes(GOOGLE_YOUTUBE_UPLOAD_SCOPE) ? (
            <div className="space-y-1">
              <p>
                <Link
                  href={`/api/integrations/google/start?capability=${encodeURIComponent(GOOGLE_YOUTUBE_VIDEO_UPLOAD_CAPABILITY)}`}
                  prefetch={false}
                  className="underline underline-offset-4"
                >
                  Grant YouTube video upload
                </Link>
              </p>
              <p className="text-xs">
                Hebun will be able to upload videos to this channel only after you approve each upload
                in Decisions. It cannot edit or delete existing videos.
              </p>
            </div>
          ) : null}

          {authority !== "allowed" ? <p>{CONNECTION_CONTROLS_WITHHELD[authority]}</p> : null}
          {mayConnect && model.connectable ? (
            <p>
              <Link
                href="/api/integrations/google/start"
                prefetch={false}
                className="underline underline-offset-4"
              >
                Connect Google
              </Link>
            </p>
          ) : null}
        </div>
      </section>
    </>
  );
}
