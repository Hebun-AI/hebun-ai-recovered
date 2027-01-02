import { en } from "./en";
import { tr, type ShellMessages } from "./tr";

/*
 * The shell's language: a per-browser cookie read on the server, like the theme. Anything but "en" is
 * Turkish. Keeping the choice on the account needs a schema change and comes with the Settings screen.
 */
export type ShellLanguage = "tr" | "en";

export const SHELL_LANGUAGE_COOKIE = "hebun-language";

export const SHELL_MESSAGES: Readonly<Record<ShellLanguage, ShellMessages>> = { tr, en };

export function resolveShellLanguage(stored: string | undefined): ShellLanguage {
  return stored === "en" ? "en" : "tr";
}
