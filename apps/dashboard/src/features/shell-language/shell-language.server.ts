import { cookies } from "next/headers";
import { SHELL_LANGUAGE_COOKIE, resolveShellLanguage, type ShellLanguage } from "./language";

export async function readShellLanguage(): Promise<ShellLanguage> {
  return resolveShellLanguage((await cookies()).get(SHELL_LANGUAGE_COOKIE)?.value);
}
