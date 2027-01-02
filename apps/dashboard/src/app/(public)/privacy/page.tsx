import type { Metadata } from "next";
import Link from "next/link";

/*
 * The public Privacy Policy.
 *
 * IT LIVES OUTSIDE THE `(dashboard)` GROUP ON PURPOSE. That group's layout is the authoritative
 * auth gate and renders the Hebun shell; a legal notice that a signed-out reader — or Google's
 * OAuth reviewer — must be able to open cannot sit behind it. `/login` is the existing precedent
 * for a public route, and this page follows it: no shell, no session, no tenant, no database.
 *
 * `/privacy` used to 404 because it fell through to `(dashboard)/[...slug]`, whose
 * `resolveModulePath` did not know the path and called `notFound()`. A concrete route file always
 * wins over that catch-all, so this file is the whole fix.
 *
 * EVERY CLAIM BELOW IS BOUNDED BY WHAT THE REPOSITORY CAN PROVE:
 *   - scopes            `GOOGLE_REQUESTED_SCOPES`, and the capabilities /integrations/google offers
 *   - Drive content     `admit-provider-document`, `admit-supplied-drive-image` / `-video`
 *   - AI disclosure     `external-ai-data-use/platform-disclosure-policy`
 *   - stored credential `integration-credentials` (sealed) + the callback's account id/label
 *   - encryption        `SECRET_ALGORITHM_AES_256_GCM`
 * Disconnecting ends use and deletes nothing, and there is no scheduled deletion job. The page says so.
 * `tests/experience-2-t1a/legal-pages-truth.ts` holds these claims to the code.
 */

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Hebun AI handles information, including Google account data.",
};

const LAST_UPDATED = "2 January 2027";
const CONTACT_EMAIL = "hebuntech@gmail.com";

function Section({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-title font-bold text-fg">{heading}</h2>
      {children}
    </section>
  );
}

/*
 * PUB-1 — THIS DOCUMENT ADOPTED THE PUBLIC SHELL. ITS LEGAL MEANING DID NOT CHANGE.
 *
 * The file moved into the `(public)` route group, so the public header and footer now surround it
 * and the URL is unchanged. Three structural things changed and nothing else:
 *
 *   1. The page no longer renders its own <main>. `(public)/layout.tsx` owns that landmark, and two
 *      <main> elements in one document is an accessibility defect, not a duplication.
 *   2. The in-page <header> became a plain heading group, so it can never be announced as a second
 *      banner alongside the site header.
 *   3. Colours moved from raw greyscale utilities to the product's own text tokens, so the legal
 *      pages read in the same ink as the rest of the public site.
 *
 * EXPERIENCE-2-T1A corrected the text on 2 January 2027: it said Hebun never reads Drive contents,
 * while the product had been reading the files a person selects.
 */
export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto flex w-full max-w-[68ch] flex-col gap-8 px-6 py-16 text-body leading-relaxed text-fg-secondary sm:px-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-display-lg font-extrabold tracking-[-0.02em] text-fg">
          Hebun AI — Privacy Policy
        </h1>
        <p className="text-label font-bold tracking-[0.12em] uppercase text-fg-muted">Last updated: {LAST_UPDATED}</p>
        <p>
          This policy describes how Hebun AI (&ldquo;Hebun&rdquo;) handles information when a
          workspace uses it and when it connects an outside account such as Google, YouTube, Instagram or
          GitHub. It describes only what the product currently does.
        </p>
      </div>

      <Section heading="Information Hebun may access">
        <p>Hebun may access and hold:</p>
        <ul className="list-disc pl-5">
          <li>
            <span className="font-medium">Google account identity.</span> Your Google account
            identifier, your email address, whether Google reports that address as verified, and —
            for Google Workspace accounts — the domain Google reports for the account.
          </li>
          <li>
            <span className="font-medium">Authorization credentials.</span> The OAuth access and
            refresh tokens Google issues when you grant access, together with the list of scopes
            Google states it granted.
          </li>
          <li>
            <span className="font-medium">Google Drive files you select,</span> only if you grant the
            per-file Drive permission described below: their contents, name, type and size.
          </li>
          <li>
            <span className="font-medium">YouTube channel information,</span> only if you connect
            YouTube: the channel&rsquo;s identifier, name and counts, and the titles, publish dates and counts of its
            videos.
          </li>
          <li>
            <span className="font-medium">Instagram and GitHub information,</span> only if you connect
            them: the Instagram professional account&rsquo;s identity, counts and posts, and the
            metadata and pull requests of the GitHub repositories you allow.
          </li>
          <li>
            <span className="font-medium">What you write or upload in Hebun,</span> such as messages to
            Heby, knowledge, drafts, tasks and decisions.
          </li>
          <li>
            <span className="font-medium">Account and sign-in information</span> you provide
            directly to Hebun, such as the email address and password credential used to sign in.
          </li>
        </ul>
      </Section>

      <Section heading="How Hebun uses information">
        <p>
          Information is used to authenticate you, to identify which Google account a workspace has
          connected, to keep that connection working, and to do the specific work you ask for, such as
          answering a question, preparing a draft or publishing content you approved.
          Hebun does not use this information for advertising, and does not sell it.
        </p>
      </Section>

      <Section heading="Google API data">
        <p>
          Hebun requests the Google scopes <code>openid</code>, <code>email</code> and{" "}
          <code>profile</code> in order to identify the connected account.
        </p>
        <p>
          For Google Drive, Hebun offers one optional permission:{" "}
          <code>https://www.googleapis.com/auth/drive.file</code>. It covers only the files you hand to Hebun in Google&rsquo;s own file picker, not the rest of your
          Drive. An organization that gave an earlier version of Hebun a wider read-only Drive permission
          keeps it until it is removed at Google; with it, Hebun can also list the names, types, dates and
          sizes of other files.
        </p>
        <p>
          <span className="font-medium">Hebun reads the contents of the files you select.</span> The
          text of a selected document can be added to your organization&rsquo;s knowledge, and a selected
          image or video can be added to its media. Hebun keeps its own copy of what you add. That copy
          stays in Hebun if the file later changes or is deleted in Drive. Hebun does not create, modify,
          share or delete files in your Drive.
        </p>
        <p>
          For YouTube, Hebun offers two optional permissions. <code>youtube.readonly</code> is used to
          confirm which channel you connected and to read the counts of its videos.{" "}
          <code>youtube.upload</code> is used to upload a video to that channel after a person in your
          organization has approved it.
        </p>
        <p>
          Hebun&rsquo;s use of information received from Google APIs adheres to the{" "}
          <a
            className="underline underline-offset-2"
            href="https://developers.google.com/terms/api-services-user-data-policy"
            rel="noreferrer noopener"
            target="_blank"
          >
            Google API Services User Data Policy
          </a>
          , including its Limited Use requirements. Data obtained from Google APIs is not used to
          train generalized artificial intelligence or machine learning models, is not sold, and is
          not transferred to others except as described below.
        </p>
      </Section>

      <Section heading="Data sharing">
        <p>
          Hebun does not sell personal information and does not share it with third parties for
          advertising or marketing.
        </p>
        <p>
          Information is transmitted to Google when Hebun makes an authorized request on your
          behalf, and it is processed by the hosting and database infrastructure Hebun runs on for
          the sole purpose of operating the service. Hebun may disclose information where it is
          legally required to do so.
        </p>
      </Section>

      <Section heading="Artificial intelligence providers">
        <p>
          Heby and the agents use a language model run by Anthropic. When your organization has
          authorized this use, Hebun sends Anthropic what the work needs: your messages, and the knowledge,
          drafts, tasks, organization structure and agent instructions that apply to it.{" "}
          <span className="font-medium">
            Knowledge can include text from Google Drive files you added.
          </span>{" "}
          Research can also send search queries to Anthropic&rsquo;s web search. An organization may
          connect its own Anthropic account, and its own agreement with Anthropic then applies.
        </p>
        <p>
          When you ask for an image or a video to be generated, the description you approve is sent to the
          generation provider: OpenAI for images and, where it is enabled, Higgsfield for video. An image
          that OpenAI generated can be sent back to it for editing. Hebun does not send the images and
          videos you supply, including those from Google Drive, to a generation provider.
        </p>
      </Section>

      <Section heading="Other services">
        <p>
          Content you approve for publication is sent to the account you chose, on Instagram or YouTube.
          E-mail from Hebun, such as address verification and password reset messages, and e-mail you approve, is delivered
          by Resend. GitHub receives the requests Hebun makes to read the repositories you allowed.
        </p>
      </Section>

      <Section heading="Payments">
        <p>
          Subscriptions are paid through Stripe, Inc., which processes your payment details under its own privacy policy.
          Hebun never receives or stores card numbers. Hebun stores only what it needs to connect a payment to your
          organization: the Stripe customer and subscription identifiers, the subscription&apos;s status, and the plan that
          results from it.
        </p>
      </Section>

      <Section heading="Data security">
        <p>
          Traffic between your browser and Hebun, and between Hebun and Google, is carried over
          HTTPS. Stored provider credentials are encrypted at rest using AES-256-GCM authenticated
          encryption, and each sealed credential is cryptographically bound to the workspace and
          credential record it belongs to, so a credential moved to another record cannot be
          decrypted. Passwords are verified on the server and are not stored in a recoverable form.
        </p>
        <p>
          No system can be guaranteed secure. This section describes the controls Hebun implements;
          it is not a warranty, and Hebun does not claim any security certification.
        </p>
      </Section>

      <Section heading="Data retention and deletion">
        <p>
          Hebun retains your Google account identifier, email address, granted scopes and encrypted
          tokens for as long as the connection exists, so that the connection can continue to be
          used. Tokens are replaced when Google issues new ones.
        </p>
        <p>
          Instagram, and your organization&rsquo;s own Anthropic account, can be disconnected in Hebun by a
          person who is allowed to manage connections. Hebun then stops using them at once. Hebun has no
          disconnect control for Google, YouTube or GitHub yet: end that access at the provider, as
          described below, or ask us to do it. Ending a connection does not delete what was already stored: encrypted copies
          of the ended tokens remain in Hebun&rsquo;s database, unused, and content you added stays in your
          organization.
        </p>
        <p>
          Hebun does not currently operate an automated retention schedule that deletes this
          information after a fixed period. To have your connection data deleted, contact Hebun at
          the address below and it will be removed from Hebun&rsquo;s records.
        </p>
      </Section>

      <Section heading="Your choices and revocation">
        <p>
          You can withdraw Hebun&rsquo;s access to your Google account at any time from your Google
          Account permissions page at{" "}
          <a
            className="underline underline-offset-2"
            href="https://myaccount.google.com/permissions"
            rel="noreferrer noopener"
            target="_blank"
          >
            myaccount.google.com/permissions
          </a>
          . Revoking there takes effect at Google and Hebun can no longer make requests with the
          revoked grant.
        </p>
        <p>
          Granting the Drive and YouTube permissions is optional and separate from signing in. Disconnecting an
          account in Hebun does not withdraw the permission at the provider; do that at the provider. You may also
          ask Hebun to delete your data by contacting the address below.
        </p>
      </Section>

      <Section heading="Contact">
        <p>
          Questions about this policy, or requests concerning your data, can be sent to{" "}
          <a className="underline underline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </Section>

      <Section heading="Changes to this policy">
        <p>
          If this policy changes, the updated version will be published at this address with a new
          last-updated date. The{" "}
          <Link className="underline underline-offset-2" href="/terms">
            Terms of Service
          </Link>{" "}
          apply alongside this policy.
        </p>
      </Section>
    </div>
  );
}
