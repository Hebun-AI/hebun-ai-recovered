/*
 * /api/agent-task-grant/withdraw — AGENT-TASK-GRANT-1. A person ends a task's data permission.
 *
 * WHY THIS IS NOT A SERVER ACTION: the browser sends one tab's server actions one at a time, so a withdrawal
 * would wait for the very model call, or the slow draft list, it is meant to end. A plain request does not wait.
 *
 * It decides nothing. The tenant and the person come from the session; the seam asks for the Governance
 * authority and only ever narrows. A request another site made is refused before the session is read.
 */
import { NextResponse } from "next/server";
import { withdrawTaskData } from "@/features/agent-task-grant/agent-task-grant.server";
import { resolveTenantContext } from "@/features/auth-runtime/request-session.server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  /* Set by the browser itself; a page cannot write it. Absent means unknown, and unknown is refused. */
  if (request.headers.get("sec-fetch-site") !== "same-origin") return NextResponse.json({ error: "cross-site" }, { status: 403 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (typeof body !== "object" || body === null) return NextResponse.json({ error: "invalid-body" }, { status: 400 });
  const { workItemId, agentId, justification } = body;
  return NextResponse.json(await withdrawTaskData(await resolveTenantContext(), { workItemId, agentId, justification }));
}
