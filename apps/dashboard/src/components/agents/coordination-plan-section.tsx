/*
 * HEBY-COORDINATOR-1 — the goal box, or one approved plan, at the top of /heby. A server component: it reads what the
 * session's organization has on record and hands it to the client part. A foreign or malformed plan id resolves to nothing.
 */
import Link from "next/link";
import type { TenantContext } from "@/features/auth/tenant/tenant-context";
import { listCoordinationPlans, readCoordinationPlan } from "@/features/heby-coordination/coordination-plan.server";
import { utcInstant } from "@/lib/format";
import { CoordinationGoal, CoordinationProgress } from "./coordination-plan";

export function CoordinationEntry() {
  return (
    <p className="text-sm">
      <Link href="/heby?plan=new" className="inline-flex min-h-9 items-center underline underline-offset-2">
        Give your agents a goal
      </Link>
    </p>
  );
}

export async function CoordinationPlanSection({ tenant, plan }: { readonly tenant: TenantContext | null; readonly plan: string }) {
  if (plan !== "new") return <CoordinationProgress key={plan} planId={plan} first={await readCoordinationPlan(tenant, plan)} />;
  const latest = await listCoordinationPlans(tenant);
  return (
    <CoordinationGoal>
      {latest.status === "unavailable" ? (
        <p className="text-fg-secondary">Earlier plans could not be read right now. This is unknown, not absent.</p>
      ) : latest.plans.length > 0 ? (
        <nav aria-label="Latest plans">
          <p className="text-fg">Latest plans</p>
          <ul className="list-disc pl-4">
            {latest.plans.map((known) => (
              <li key={known.planId}>
                <Link href={`/heby?plan=${known.planId}`} className="break-words underline underline-offset-2">
                  {known.goal.length > 90 ? `${known.goal.slice(0, 90)}…` : known.goal}
                </Link>{" "}
                <span className="text-fg-muted">{utcInstant(known.approvedAt)}</span>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </CoordinationGoal>
  );
}
