"use client";

/*
 * hebun-2-shell.tsx — the Experience 2.0 frame (T1b): sidebar above 820px, bottom bar at or below it.
 *
 * It owns no fact. The account, the language and the decision count come from the authenticated layout,
 * and every row is a plain link to a route that keeps its own authority checks. Its token values
 * live in `styles/theme-hebun-2.css`, a scope the older shells never match.
 */
import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronsUpDown, Gauge, LogOut, Menu, PanelLeft, UserRound } from "lucide-react";
import { logoutAction } from "@/app/login/actions";
import { Drawer } from "@/components/ui/modal";
import { useTheme } from "@/components/theme/theme-provider";
import { HEBUN_2_FIXED, HEBUN_2_NAV, resolveActiveNavHref, type Hebun2NavGroup, type Hebun2NavItem } from "@/config/customer-nav";
import { hebyWorkspaceHref } from "@/features/heby-surface";
import { SHELL_LANGUAGE_COOKIE, type ShellLanguage } from "@/features/shell-language/language";
import type { ShellMessages } from "@/features/shell-language/tr";
import { THEMES, THEME_COOKIE_MAX_AGE_SECONDS } from "@/features/theme/theme";
import { cn } from "@/lib/utils";
import { initialsOf, type ShellAccount } from "./account-menu";
import { useHebyFocus } from "./heby/heby-focus-mode";
import { usePendingDecisions } from "./pending-decisions";

const ALL: readonly Hebun2NavGroup[] = [...HEBUN_2_NAV, { label: "", items: Object.values(HEBUN_2_FIXED) }];
const ITEMS = ALL.flatMap((group) => group.items);
/* The four places within a thumb's reach; everything else is in the menu. */
const BAR = ["/home", "/approvals", "/heby", "/director/work"].map((href) => ITEMS.find((item) => item.href === href)!);

/* Selection is one neutral plate everywhere. The accent belongs to Heby's mark and to waiting decisions. */
const FOCUS = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-ring";
const EASE = "transition-colors duration-(--dur-fast)";

function Orb({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("grid shrink-0 place-items-center rounded-full bg-primary text-on-primary", className)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="size-2/3">
        <path d="M6.8 5.2a9.6 9.6 0 0 0 0 13.6M17.2 5.2a9.6 9.6 0 0 1 0 13.6" />
        <circle cx="12" cy="12" r="3.1" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

/** What a screen reader hears for a row: the decision count in words, never a bare number. */
function nameOf(item: Hebun2NavItem, pending: number | null, t: ShellMessages): string {
  if (item.href !== "/approvals" || !pending) return t[item.label];
  return pending === 1 ? t.approvalsWaitingOne : t.approvalsWaiting.replace("#", String(pending));
}

interface MenuProps {
  readonly account: ShellAccount | null;
  readonly language: ShellLanguage;
  readonly t: ShellMessages;
  readonly active: string | null;
}

function Row({ item, t, active, compact = false, onNavigate }: Pick<MenuProps, "t" | "active"> & { item: Hebun2NavItem; compact?: boolean; onNavigate?: () => void }) {
  const pending = usePendingDecisions();
  const current = item.href === active;
  const count = item.href === "/approvals" && pending ? pending : null;
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={current ? "page" : undefined}
      aria-label={nameOf(item, pending, t)}
      title={compact ? t[item.label] : undefined}
      onClick={onNavigate}
      className={cn(
        "relative flex h-(--shell-row-h) items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-fg",
        EASE,
        FOCUS,
        compact && "justify-center px-0",
        current ? "bg-surface-raised shadow-xs" : "hover:bg-(--shell-hover)",
      )}
    >
      <Icon aria-hidden="true" className={cn("size-4.5 shrink-0 stroke-[1.75]", !current && "text-fg-muted")} />
      {compact ? null : <span className="min-w-0 flex-1 truncate">{t[item.label]}</span>}
      {count ? (
        <span
          aria-hidden="true"
          data-pending-decisions={count}
          className={cn(
            "font-semibold tabular-nums",
            compact ? "absolute left-1/2 top-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-label leading-4 text-on-primary" : "text-primary",
          )}
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}

function HebyRow({ t, active, pathname, compact = false, onNavigate }: Pick<MenuProps, "t" | "active"> & { pathname: string; compact?: boolean; onNavigate?: () => void }) {
  const current = active === HEBUN_2_FIXED.heby.href;
  return (
    <Link
      href={hebyWorkspaceHref(pathname)}
      aria-current={current ? "page" : undefined}
      aria-label={t.heby}
      title={compact ? t.heby : undefined}
      onClick={onNavigate}
      className={cn(
        "flex shrink-0 items-center gap-2.5 rounded-xl px-2.5",
        EASE,
        FOCUS,
        compact ? "h-12 justify-center px-0" : "h-14",
        current ? "bg-surface-raised shadow-xs" : "hover:bg-(--shell-hover)",
      )}
    >
      <Orb className="size-8.5" />
      {compact ? null : (
        <span className="min-w-0">
          <span className="block truncate text-[0.9375rem] leading-5 font-semibold text-fg">{t.heby}</span>
          <span className="block truncate text-meta text-fg-muted">{t.hebyDetail}</span>
        </span>
      )}
    </Link>
  );
}

function NavGroups({ t, active, compact = false, onNavigate }: Pick<MenuProps, "t" | "active"> & { compact?: boolean; onNavigate?: () => void }) {
  return HEBUN_2_NAV.map((group) => (
    <section key={group.label} aria-label={group.label ? t[group.label] : undefined} className={cn(compact && "border-border not-first:mt-2 not-first:border-t not-first:pt-2")}>
      {group.label && !compact ? <h2 className="px-2.5 pb-1.5 pt-4 text-meta font-medium text-fg-muted">{t[group.label]}</h2> : null}
      <ul className="grid gap-px">
        {group.items.map((item) => (
          <li key={item.href}>
            <Row item={item} t={t} active={active} compact={compact} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </section>
  ));
}

function Choice({ label, options }: { label: string; options: readonly { text: string; lang?: string; on: boolean; choose: () => void }[] }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex items-center gap-1 px-2.5">
      <span id={id} className="flex-1 text-meta text-fg-muted">{label}</span>
      {options.map((option) => (
        <button
          key={option.text}
          type="button"
          lang={option.lang}
          aria-pressed={option.on}
          onClick={option.choose}
          className={cn("h-(--shell-row-h) rounded-lg px-2.5 text-meta font-medium", EASE, FOCUS, option.on ? "bg-surface-sunken text-fg" : "text-fg-muted hover:text-fg")}
        >
          {option.text}
        </button>
      ))}
    </div>
  );
}

const MENU_ROW = cn("flex h-(--shell-row-h) w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-fg hover:bg-(--shell-hover)", EASE, FOCUS);

/** Plan, theme, language and sign-out. The same block sits in the desktop popover and in the phone's menu. */
function AccountOptions({ account, language, t, onNavigate }: Omit<MenuProps, "active"> & { onNavigate?: () => void }) {
  const theme = useTheme();
  const router = useRouter();
  const speak = (next: ShellLanguage) => {
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    document.cookie = `${SHELL_LANGUAGE_COOKIE}=${next}; path=/; max-age=${THEME_COOKIE_MAX_AGE_SECONDS}; samesite=lax${secure}`;
    router.refresh();
  };
  return (
    <div className="grid gap-0.5">
      <Link href="/account/plan" onClick={onNavigate} className={MENU_ROW}>
        <Gauge aria-hidden="true" className="size-4 text-fg-muted" />
        {t.plan}
      </Link>
      {theme ? (
        <Choice label={t.theme} options={THEMES.map((name) => ({ text: t[name], on: theme.theme === name, choose: () => theme.theme !== name && theme.toggle() }))} />
      ) : null}
      <Choice
        label={t.language}
        options={[
          { text: "Türkçe", lang: "tr", on: language === "tr", choose: () => speak("tr") },
          { text: "English", lang: "en", on: language === "en", choose: () => speak("en") },
        ]}
      />
      {account ? (
        <form action={logoutAction}>
          <button type="submit" className={MENU_ROW}>
            <LogOut aria-hidden="true" className="size-4 text-fg-muted" />
            {t.signOut}
          </button>
        </form>
      ) : null}
    </div>
  );
}

function Avatar({ account }: { account: ShellAccount | null }) {
  return (
    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-fg text-meta font-semibold text-background">
      {initialsOf(account?.name ?? null) || <UserRound className="size-4" />}
    </span>
  );
}

function Who({ account, t }: Pick<MenuProps, "account" | "t">) {
  return (
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-sm leading-4.5 font-semibold text-fg">{account?.name ?? t.account}</span>
      {account?.organization ? <span className="block truncate text-meta text-fg-muted">{account.organization}</span> : null}
    </span>
  );
}

function Sidebar({ account, language, t, active, pathname, collapsed, onToggle }: MenuProps & { pathname: string; collapsed: boolean; onToggle: () => void }) {
  const menuId = useId();
  return (
    <aside lang={language} className={cn("fixed inset-y-0 left-0 z-(--z-sticky) flex flex-col max-[820px]:hidden", collapsed ? "w-16" : "w-64")}>
      <div className={cn("flex shrink-0 items-center gap-2.5", collapsed ? "flex-col pb-2 pt-4.5" : "h-14 pl-4.5 pr-2")}>
        <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" className="size-5 shrink-0">
          <path d="M4.5 2.5v15M15.5 2.5v15" />
          <circle cx="10" cy="10" r="2.4" fill="currentColor" stroke="none" />
        </svg>
        <span className={cn("flex-1 text-base font-semibold tracking-tight", collapsed && "sr-only")}>Hebun</span>
        <button type="button" onClick={onToggle} aria-expanded={!collapsed} aria-label={t.toggleMenu} title={t.toggleMenu} className={cn("grid size-8.5 shrink-0 place-items-center rounded-lg text-fg-muted hover:bg-(--shell-hover) hover:text-fg", EASE, FOCUS)}>
          <PanelLeft aria-hidden="true" className="size-4.5 stroke-[1.75]" />
        </button>
      </div>
      <nav aria-label={t.mainMenu} className="flex min-h-0 flex-1 flex-col px-2">
        <HebyRow t={t} active={active} pathname={pathname} compact={collapsed} />
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-3.5">
          <NavGroups t={t} active={active} compact={collapsed} />
        </div>
        <div className="border-t border-border py-2">
          <Row item={HEBUN_2_FIXED.settings} t={t} active={active} compact={collapsed} />
        </div>
      </nav>
      <div className="shrink-0 px-2 pb-2">
        <button
          type="button"
          popoverTarget={menuId}
          aria-label={[account?.name, account?.organization].filter(Boolean).join(", ") || t.account}
          className={cn("flex h-12 w-full items-center gap-2.5 rounded-lg px-2 hover:bg-(--shell-hover)", EASE, FOCUS, collapsed && "justify-center px-0")}
        >
          <Avatar account={account} />
          {collapsed ? null : (
            <>
              <Who account={account} t={t} />
              <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-fg-muted" />
            </>
          )}
        </button>
        {/* Native popover: Escape, a click outside and the return of focus are the browser's. */}
        <div id={menuId} popover="auto" className="inset-auto bottom-15.5 left-2 m-0 w-64 rounded-xl border border-border bg-surface-raised p-1.5 text-fg shadow-lg">
          <AccountOptions account={account} language={language} t={t} />
        </div>
      </div>
    </aside>
  );
}

function BottomBar({ account, language, t, active, pathname }: MenuProps & { pathname: string }) {
  const [open, setOpen] = useState(false);
  const pending = usePendingDecisions();
  const close = () => setOpen(false);

  /* A route change closes the menu, browser back and forward included. */
  useEffect(() => {
    const timer = window.setTimeout(() => setOpen(false), 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  const cell = (on: boolean) => cn("relative flex h-12.5 flex-col items-center justify-center gap-0.5 rounded-lg text-label", EASE, FOCUS, on ? "font-semibold text-fg" : "font-medium text-fg-muted");
  return (
    <div lang={language} className="min-[821px]:hidden">
      <nav aria-label={t.mainMenu} className="fixed inset-x-0 bottom-0 z-(--z-sticky) grid grid-cols-5 border-t border-border bg-background px-1 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))]">
        {BAR.map((item) => {
          const Icon = item.icon;
          const heby = item === HEBUN_2_FIXED.heby;
          return (
            <Link key={item.href} href={heby ? hebyWorkspaceHref(pathname) : item.href} aria-current={item.href === active ? "page" : undefined} aria-label={nameOf(item, pending, t)} className={cell(item.href === active)}>
              {heby ? <Orb className="-my-0.5 size-7" /> : <Icon aria-hidden="true" className="size-5.5 stroke-[1.75]" />}
              <span className="max-w-full truncate">{t[item.label]}</span>
              {item.href === "/approvals" && pending ? (
                <span aria-hidden="true" data-pending-decisions={pending} className="absolute left-1/2 top-0.5 ml-1 min-w-4 rounded-full bg-primary px-1 text-center font-semibold leading-4 tabular-nums text-on-primary">
                  {pending}
                </span>
              ) : null}
            </Link>
          );
        })}
        <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} className={cell(false)}>
          <Menu aria-hidden="true" className="size-5.5 stroke-[1.75]" />
          {t.menu}
        </button>
      </nav>
      <Drawer open={open} onClose={close} title={t.menu} closeLabel={t.close} className="mr-auto ml-0 w-[min(300px,86vw)] border-r border-l-0 bg-background">
        <nav aria-label={t.mainMenu} className="-mx-3">
          <HebyRow t={t} active={active} pathname={pathname} onNavigate={close} />
          <div className="py-3">
            <NavGroups t={t} active={active} onNavigate={close} />
          </div>
          <div className="border-t border-border py-2">
            <Row item={HEBUN_2_FIXED.settings} t={t} active={active} onNavigate={close} />
          </div>
        </nav>
        <div className="-mx-3 border-t border-border pt-2">
          <div className="flex h-12 items-center gap-2.5 px-2">
            <Avatar account={account} />
            <Who account={account} t={t} />
          </div>
          <AccountOptions account={account} language={language} t={t} onNavigate={close} />
        </div>
      </Drawer>
    </div>
  );
}

export function Hebun2Shell({
  account,
  language,
  messages: t,
  children,
}: {
  account: ShellAccount | null;
  language: ShellLanguage;
  messages: ShellMessages;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = resolveActiveNavHref(ALL, pathname);
  /* On Heby the released focus mode decides, so its own panels and this menu never fight for width. */
  const focus = useHebyFocus();
  const [shut, setShut] = useState(false);
  const collapsed = focus.eligible ? focus.focused : shut;
  const title = ITEMS.find((item) => item.href === active);
  const { notifications } = HEBUN_2_FIXED;
  const Bell = notifications.icon;

  return (
    <div data-shell-experience="hebun-2" className="min-h-dvh bg-background text-fg">
      <Sidebar account={account} language={language} t={t} active={active} pathname={pathname} collapsed={collapsed} onToggle={() => (focus.eligible ? focus.toggle() : setShut(!shut))} />
      <div className={cn("min-w-0 min-[821px]:py-2 min-[821px]:pr-2", collapsed ? "min-[821px]:pl-16" : "min-[821px]:pl-64")}>
        <div data-shell-sheet="" className="bg-surface min-[821px]:min-h-[calc(100dvh-1rem)] min-[821px]:rounded-xl min-[821px]:shadow-xs">
          <header lang={language} className="sticky top-0 z-(--z-sticky) flex h-(--topbar-h) items-center gap-2 rounded-t-xl bg-surface pl-4 pr-2 sm:pl-6 lg:pl-8">
            <p className="min-w-0 flex-1 truncate text-sm font-semibold max-[820px]:text-base">{title ? t[title.label] : "Hebun"}</p>
            <Link
              href={notifications.href}
              aria-label={t.notifications}
              title={t.notifications}
              aria-current={active === notifications.href ? "page" : undefined}
              className={cn("grid size-9 place-items-center rounded-lg text-fg-muted hover:bg-(--shell-hover) hover:text-fg max-[820px]:size-11", EASE, FOCUS)}
            >
              <Bell aria-hidden="true" className="size-4.5 stroke-[1.75]" />
            </Link>
          </header>
          <main className="mx-auto flex w-full min-w-0 max-w-[1800px] flex-col px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">{children}</main>
        </div>
      </div>
      <BottomBar account={account} language={language} t={t} active={active} pathname={pathname} />
    </div>
  );
}
