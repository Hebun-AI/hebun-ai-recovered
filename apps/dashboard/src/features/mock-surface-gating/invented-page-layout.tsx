import { notFound } from "next/navigation";
import { organizationalDemoDataPermitted } from "./gate.server";

/**
 * EXPERIENCE-2-T1A — the layout of a route tree that shows invented records.
 *
 * The same decision the dashboard and the goals model already ask for: outside the demo shell the
 * address answers "not found". The pages and their code stay; nothing here grants or refuses access.
 */
export default function InventedPageLayout({ children }: { readonly children: React.ReactNode }) {
  if (!organizationalDemoDataPermitted()) notFound();
  return children;
}
