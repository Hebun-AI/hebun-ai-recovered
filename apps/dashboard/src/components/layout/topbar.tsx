"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ClipboardCheck } from "lucide-react";
import { resolveShellSurface } from "@/config/workspace-nav";
import { CUSTOMER_NAV, resolveActiveNavHref } from "@/config/customer-nav";
import { MobileNav } from "./mobile-nav";
import { useShellExperience } from "./role-context";
import { HebyLauncher } from "./heby/heby-launcher";
import { HebyFocusControl } from "./heby/heby-focus-mode";
import { AccountMenu, type ShellAccount } from "./account-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";

/*
 * Global chrome (Level-1). Kept deliberately lean:
 *   left    — mobile menu / tablet sections trigger / active workspace title
 *   right   — approvals attention · notifications · Heby · account
 * EXPERIENCE-2-T1A removed the search and organization buttons: neither could be used.
 * Internal architecture concepts never appear here.
 */

export function TopBar({ account = null }: { account?: ShellAccount | null }) {
  const pathname = usePathname();
  /*
   * The identity chrome names the surface the operator is ON, so it asks the question that can be
   * answered `null`. It used to ask `resolveActiveWorkspace`, whose type cannot say "none of the
   * seven" and therefore answered "Command" — on `/heby`, a released and deliberately protected
   * surface, under Command's own tagline. Heby is still not a workspace and gains none here; the
   * shell simply stops claiming it is one.
   */
  const resolved = resolveShellSurface(pathname);
  /* P2 Phase 2B: the customer header names the row its own navigation marks current. */
  const customerHref = useShellExperience() === "customer" ? resolveActiveNavHref(CUSTOMER_NAV, pathname) : null;
  const customerLabel = CUSTOMER_NAV.flatMap((g) => g.items).find((item) => item.href === customerHref)?.label;
  const surface = customerLabel ? { ...resolved, label: customerLabel } : resolved;
  return (
    <header
      /*
       * The stylesheet's handle on the global chrome. Focused mode uses it to let the top bar
       * RECEDE into Heby's field — it never removes it, never changes its height, and never takes
       * a control out of it.
       */
      data-shell="topbar"
      className="sticky top-0 z-(--z-sticky) flex h-(--topbar-h) min-w-0 items-center gap-3 border-b border-border bg-surface px-4 sm:px-6"
    >
      <MobileNav />
      <HebyFocusControl />

      {/*
        ── THE TOP BAR NAMES THE SURFACE; IT DOES NOT DESCRIBE IT ─────────────
        VI-2. This slot used to carry the surface tagline too, in a 208px column, `truncate`d.
        Measured in the authenticated product: it was cut on FIVE of seven surfaces at ≥1024px
        (Command 425px of 208, Heby 470, Intelligence 266, Platform 242, Governance 224) and on
        three of seven at 768px. A description severed mid-clause is not a shorter description.

        Widening it is not available: at 1440px there are 23px between this slot and the search
        field, and 12px at 1024px. Only 1920px has slack, so growing the column would fix the one
        width that was least broken. Wrapping is not available either — Command's sentence needs
        three lines at 208px, which is 83px inside a 64px bar.

        So the duplicate goes. `SecondaryNavContent` retains the complete sentence where the mobile
        sheet has room for workspace context; the compact inline desktop list needs only destinations.

        The title stays, at every width, and is never truncated: the widest of the eight surface
        names is "Governance" at 83.1px in a slot that is 208px at ≥1024, 245–269px at 768, and
        110px at 390.
      */}
      <div className="min-w-0 flex-1 lg:flex-none lg:w-52">
        <p className="truncate text-sm font-semibold text-fg">{surface.label}</p>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <Link
          href="/approvals"
          aria-label="Approvals — pending attention"
          className="relative flex size-10 items-center justify-center rounded-lg text-fg-secondary transition-colors duration-(--dur-fast) hover:bg-surface-sunken hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-ring"
        >
          <ClipboardCheck className="size-4" />
        </Link>

        {/* V1-STAGE-3 — the in-app notification center: a read-time projection, nothing sent. */}
        <Link
          href="/notifications"
          aria-label="Notifications"
          className="relative flex size-10 items-center justify-center rounded-lg text-fg-secondary transition-colors duration-(--dur-fast) hover:bg-surface-sunken hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-ring"
        >
          <Bell className="size-4" />
        </Link>

        <HebyLauncher variant="topbar" />

        {/* P2 Phase 2A — Light / Dark. Renders nothing outside a theme scope. */}
        <ThemeToggle />

        {/*
          The account control. It used to be a disabled button with a name and role written into this
          file; it now shows who the authenticated layout resolved and opens the menu that holds the
          existing Sign out (`logoutAction`).
        */}
        <AccountMenu account={account} />
      </div>
    </header>
  );
}
