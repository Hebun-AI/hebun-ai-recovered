/*
 * heby-model-live/claude-http-transport.server.ts — the REAL Claude transport (R2D prep).
 *
 * PREPARED, NOT PROVEN. This is the only module in the Heby model stack that can reach the
 * network. It implements the same injectable `ClaudeTransport` seam the R2B fake transport
 * implements, so the existing client + validator turn its output into a validated result with
 * zero new coupling. It lives in its OWN feature so the R2B foundation (`heby-model`) stays
 * provably network-free.
 *
 * Discipline (Steps 14–17):
 * - Server only. Never import from client code.
 * - Direct HTTPS via fetch — zero new dependencies, no SDK, minimal blast radius.
 * - Explicit model id (from the request) and a server-only API key (never logged/returned).
 * - Hard timeout via AbortController; NO automatic retries.
 * - A per-INSTANCE live-call ceiling and a hard output-token ceiling (see MAX_LIVE_CALLS).
 * - Typed, redacted error mapping; the raw provider response never leaves this module.
 *
 * AUTHORITY, AS IT ACTUALLY STANDS. Deployment configuration SELECTS and constructs this
 * transport (`HEBUN_MODEL_TRANSPORT=live` plus a credential to build it); the durable R2E
 * Director connectivity control AUTHORIZES whether a request may be dispatched at all, and is
 * read before any transport is selected. The former `HEBUN_MODEL_LIVE_CALL_AUTHORIZED` env gate
 * is RETIRED and inert — selection no longer reads it. Constructing this performs no I/O; only
 * `send()` would call out.
 */

/*
 * APF-5 — the owning submodules, never the barrel: the barrel re-exports the generator, which
 * imports this transport, and a read-only projection that only selects a transport must not
 * reach the generator's disclosure-evidence writer through it.
 */
import { ModelConnectivityError } from "@/features/heby-model/model-error";
import { WEB_SEARCH_MAX_USES_CEILING, parseWebResearchTrace } from "@/features/heby-model/web-research-trace";
import type {
  ClaudeTransport,
  ClaudeTransportContentBlock,
  ClaudeTransportRequest,
  ClaudeTransportResponse,
} from "@/features/heby-model/claude-transport";
/*
 * Direct file import, not the package index: `heby-model`'s index re-exports the transport
 * selector, which imports THIS module, so reaching the ceiling through the index would deepen an
 * existing cycle for no reason.
 */
import { MODEL_OUTPUT_TOKEN_CEILING } from "@/features/heby-model/model-connectivity-environment.server";
import {
  getProcessLiveSpendBudget,
  liveBudgetExhaustedError,
  type LiveSpendBudget,
} from "./live-spend-budget.server";

export const ANTHROPIC_MESSAGES_URL = "https://api.anthropic.com/v1/messages";
export const ANTHROPIC_VERSION = "2023-06-01";
export const ANTHROPIC_API_KEY_ENV = "ANTHROPIC_API_KEY";

/**
 * How many live calls ONE transport instance will make. It is exactly that, and no more.
 *
 * ── WHAT THIS IS NOT (corrected at R2F.1) ────────────────────────────────────
 *
 * This was described as a "per-process live-call budget". It is not one, and never was. The
 * counter it guards (`calls`) lives in the closure `createLiveClaudeTransport` returns, and
 * `selectModelTransport` builds a FRESH transport on every request — nothing memoises it. So the
 * count resets each time, and the true guarantee is the narrow one stated above: within a single
 * transport instance, and therefore within a single answered request, at most one call goes out.
 *
 * ── AND WHAT NOW STANDS BESIDE IT (R2G) ─────────────────────────────────────
 *
 * That left Hebun with nothing between "Director off" and "unbounded". A shared per-PROCESS
 * budget now fills it — see `live-spend-budget.server.ts` — and this per-instance cap is kept
 * beside it as the narrow guarantee it always was, not as the spend bound it was mistaken for.
 *
 * The per-process budget is honestly per-process: it bounds a BURST inside one instance. It is
 * NOT a durable deployment-wide quota, not tenant billing, not tenant authorization, not
 * Governance, and not a guarantee about total spend across a serverless deployment, where many
 * instances exist and recycle. Who may own a DURABLE spend bound is still unresolved; R2F.1
 * measures usage and deliberately governs none of it.
 */
export const MAX_LIVE_CALLS = 1;

/**
 * The per-request output ceiling — DERIVED, not declared (R2G — K-1).
 *
 * This used to be an independent `300` while the configuration authority defaulted to `1024`,
 * so the released default guaranteed a refusal here before any network I/O. The number is now
 * owned by the configuration module and imported, which is why the two can no longer disagree.
 * The check below stays: it is the last thing before the wire, and defence in depth at a spend
 * boundary is worth one comparison.
 */
export const MAX_LIVE_OUTPUT_TOKENS = MODEL_OUTPUT_TOKEN_CEILING;
export const LIVE_REQUEST_TIMEOUT_MS = 30_000;
/*
 * P6-3 — A WEB-SEARCHING REQUEST. The provider runs the searches inside the one request, so it takes
 * longer; it still makes exactly one HTTP call, and the per-request search cap is a hard ceiling here,
 * the last place before the wire: a request asking for more searches, or for a non-integer count, is
 * refused before any budget unit is spent. The basic tool version is used on purpose: the dynamic-
 * filtering versions run provider-side code execution, a further data flow no decision covers.
 */
export const LIVE_WEB_SEARCH_TIMEOUT_MS = 90_000;
export const WEB_SEARCH_TOOL_VERSION = "web_search_20250305";

/** Minimal fetch shape — injectable so request/error handling is provable with NO real call. */
export type FetchLike = (
  input: string,
  init: {
    readonly method: string;
    readonly headers: Record<string, string>;
    readonly body: string;
    readonly signal?: AbortSignal;
  },
) => Promise<{ readonly ok: boolean; readonly status: number; json(): Promise<unknown> }>;

/**
 * P5 BYOK (B4/B6/B7) — WHOSE CREDENTIAL THIS TRANSPORT SENDS WITH. Carried on the transport itself so
 * the data-use gate checks, and the message row records, the credential that actually sends — never a
 * second guess made elsewhere. `tenant` names the tenant's connection and the account ref its
 * processor attestation lives under; never the key.
 */
export type AnthropicCredentialSource =
  | { readonly source: "platform" }
  | { readonly source: "tenant"; readonly integrationId: string; readonly accountRef: string };

/**
 * Runs `run` with the tenant's key opened for that one call, or throws a `ModelConnectivityError`.
 * Supplied by `provider-anthropic`; this module never reads a credential store.
 */
export type WithTenantApiKey = <T>(run: (apiKey: string) => Promise<T>) => Promise<T>;

export interface LiveClaudeTransportConfig {
  /** Server-only platform API key. Read once; never logged, returned, or persisted. */
  readonly apiKey?: string;
  /**
   * P5 BYOK — the tenant's key, opened only around the one fetch. When present, `apiKey` is not
   * used and there is NO fallback to it: a failure here refuses the call.
   */
  readonly tenantCredential?: { readonly withApiKey: WithTenantApiKey; readonly integrationId: string; readonly accountRef: string };
  /** Hard cap on live calls for this transport instance. Defaults to MAX_LIVE_CALLS (1). */
  readonly maxLiveCalls?: number;
  readonly timeoutMs?: number;
  /** Injectable transport for tests. Production uses the global fetch. */
  readonly fetchImpl?: FetchLike;
  /**
   * The shared per-process live-call budget. Defaults to the process singleton, which is what
   * makes the bound survive a new transport instance — see `live-spend-budget.server.ts`.
   */
  readonly spendBudget?: LiveSpendBudget;
}

function assertServerRuntime(): void {
  if (typeof window !== "undefined") {
    throw new Error("The live Claude transport is server-only.");
  }
}

/** Presence only — never the value. Presence is not authentication, reachability, or success. */
export function isLiveCredentialPresent(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  return Boolean(env[ANTHROPIC_API_KEY_ENV]?.trim());
}

/** How long a refused response may take to yield its error type. Past it, the status alone decides. */
const ERROR_BODY_READ_TIMEOUT_MS = 2_000;

/**
 * AI-FAILURE-TRUTH-1 — the one structured value read from a refused response: whether its
 * `error.type` is `billing_error`. A closed comparison, so the provider's free text is never read,
 * returned, stored or logged, and an unreadable body is simply `false`.
 */
async function hasBillingErrorType(response: { json(): Promise<unknown> }): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const body = await Promise.race([
      response.json(),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), ERROR_BODY_READ_TIMEOUT_MS);
      }),
    ]);
    const error = (body as { error?: { type?: unknown } } | null)?.error;
    return error?.type === "billing_error";
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Map an HTTP status and closed error type to a typed, redacted connectivity error. */
function mapStatus(status: number, billingErrorType: boolean): ModelConnectivityError {
  if (status === 402 || billingErrorType) return new ModelConnectivityError("provider-billing");
  if (status === 401 || status === 403) return new ModelConnectivityError("authentication-failed");
  if (status === 429) return new ModelConnectivityError("provider-rate-limited");
  if (status >= 500) return new ModelConnectivityError("provider-unavailable");
  if (status >= 400) return new ModelConnectivityError("provider-request-rejected");
  return new ModelConnectivityError("unknown-provider-error");
}

function asContentBlocks(value: unknown): readonly ClaudeTransportContentBlock[] {
  if (!Array.isArray(value)) return [];
  return value.map((block) => {
    const b = block as { type?: unknown; text?: unknown };
    return {
      type: typeof b.type === "string" ? b.type : "unknown",
      text: typeof b.text === "string" ? b.text : undefined,
    };
  });
}

/** Project the Anthropic payload into the neutral transport response. Unknown fields stay undefined. */
function toTransportResponse(payload: unknown, requestedModel: string, webSearch: boolean): ClaudeTransportResponse {
  const p = (payload ?? {}) as {
    id?: unknown; model?: unknown; content?: unknown; stop_reason?: unknown;
    usage?: {
      input_tokens?: unknown; output_tokens?: unknown;
      cache_creation_input_tokens?: unknown; cache_read_input_tokens?: unknown;
      server_tool_use?: { web_search_requests?: unknown } | null;
    };
  };
  const reported = (value: unknown) => (typeof value === "number" ? value : undefined);
  return {
    id: typeof p.id === "string" ? p.id : undefined,
    model: typeof p.model === "string" ? p.model : requestedModel,
    content: asContentBlocks(p.content),
    stopReason: typeof p.stop_reason === "string" ? p.stop_reason : undefined,
    usage: {
      inputTokens: reported(p.usage?.input_tokens),
      outputTokens: reported(p.usage?.output_tokens),
      cacheWriteTokens: reported(p.usage?.cache_creation_input_tokens),
      cacheReadTokens: reported(p.usage?.cache_read_input_tokens),
      webSearches: reported(p.usage?.server_tool_use?.web_search_requests),
    },
    ...(webSearch ? { webResearch: parseWebResearchTrace(p.content, p.usage) } : {}),
  };
}

/**
 * Build the live Claude transport. Constructing it is inert (no I/O). Only `send()` calls out,
 * and it fails closed on a missing key, an over-budget output bound, or an exhausted call
 * budget — before any request is dispatched.
 */
/*
 * EXTERNAL-AI-DATA-USE-B2 — THIS TRANSPORT IS EGRESS TO anthropic/messages, AND SAYS SO.
 *
 * The generator requires a data-use authorization for any transport carrying this mark. This file is
 * the only one in `src` that reaches the Anthropic host (a B2 firewall test pins that), so the mark
 * cannot be missing from a transport that actually crosses the trust boundary. A fake transport has
 * no mark because it discloses nothing.
 */
export const ANTHROPIC_MESSAGES_EGRESS: unique symbol = Symbol.for("hebun.external-ai.anthropic-messages-egress");

export function isAnthropicMessagesEgress(transport: ClaudeTransport | undefined): boolean {
  return Boolean(transport && (transport as unknown as Record<symbol, unknown>)[ANTHROPIC_MESSAGES_EGRESS] === true);
}

const ANTHROPIC_CREDENTIAL: unique symbol = Symbol("hebun.anthropic-credential-source");

/** The credential a live Anthropic transport sends with; null for any other transport. */
export function anthropicCredentialOf(transport: ClaudeTransport | undefined): AnthropicCredentialSource | null {
  const value = (transport as unknown as Record<symbol, unknown> | undefined)?.[ANTHROPIC_CREDENTIAL];
  return (value as AnthropicCredentialSource | undefined) ?? null;
}

/*
 * AP-3 — PROCESS-BUDGET ADMISSION BEFORE THE EVIDENCE, NOT A BYPASS OF IT.
 *
 * The persistent dispatch cap must consume this transport's process-budget unit BEFORE the
 * disclosure evidence is committed, so a budget refusal leaves no evidence and charges no cap. That
 * moves the consumption earlier; it never skips it. The key is module-private (not `Symbol.for`),
 * so the only way to reach it is `prepayLiveDispatch`, and the only thing that sets the prepaid flag
 * is a unit this transport actually took from its own budget. The flag is single-use and belongs to
 * one transport instance, which itself makes at most one call. No caller can mark a send as paid
 * without paying.
 */
const PREPAY_LIVE_DISPATCH: unique symbol = Symbol("hebun.live-dispatch-prepay");

/**
 * Consume this live transport's process-budget unit now, for the send that follows. True when the
 * unit was granted. False when the budget is exhausted, the instance has made its call, a unit is
 * already prepaid, or the transport is not the live Anthropic transport.
 */
export function prepayLiveDispatch(transport: ClaudeTransport | undefined): boolean {
  const prepay = (transport as unknown as Record<symbol, unknown> | undefined)?.[PREPAY_LIVE_DISPATCH];
  return typeof prepay === "function" ? (prepay as () => boolean)() : false;
}

export function createLiveClaudeTransport(config: LiveClaudeTransportConfig): ClaudeTransport {
  assertServerRuntime();
  const tenantCredential = config.tenantCredential;
  const apiKey = tenantCredential ? "" : config.apiKey?.trim();
  if (!tenantCredential && !apiKey) {
    throw new ModelConnectivityError("missing-credential", "No Anthropic API key is configured.");
  }
  const credential: AnthropicCredentialSource = tenantCredential
    ? { source: "tenant", integrationId: tenantCredential.integrationId, accountRef: tenantCredential.accountRef }
    : { source: "platform" };
  const maxCalls = config.maxLiveCalls ?? MAX_LIVE_CALLS;
  const timeoutMs = config.timeoutMs ?? LIVE_REQUEST_TIMEOUT_MS;
  const doFetch: FetchLike = config.fetchImpl ?? (globalThis.fetch as unknown as FetchLike);
  const budget = config.spendBudget ?? getProcessLiveSpendBudget();
  let calls = 0;
  let prepaid = false;

  const transport = {
    [ANTHROPIC_CREDENTIAL]: credential,
    [ANTHROPIC_MESSAGES_EGRESS]: true,
    async send(request: ClaudeTransportRequest): Promise<ClaudeTransportResponse> {
      /*
       * EVERY GATE IS CHECKED BEFORE ANY NETWORK I/O, IN THIS ORDER, AND THE ORDER MATTERS.
       *
       *   1. the output bound      — a local refusal, and it costs nothing to detect
       *   2. this instance's cap   — pure, no shared state consumed
       *   3. the PROCESS budget    — the only one that MUTATES, so it is consumed last
       *
       * A refusal from (1) or (2) must not spend a unit of (3): a request that never reached
       * the wire did not cost anything, and a limiter that charged for it would drain the
       * deployment's allowance on misconfiguration alone.
       *
       * Conversely (3) is consumed BEFORE the fetch, not after. A dispatched request may have
       * cost money even if it then times out or errors, so the conservative direction is to
       * count it the moment it is allowed to go out.
       */
      /*
       * 0. RELEVANCE-2A — STRUCTURED OUTPUT IS NOT SERIALISED HERE, AND THAT IS DELIBERATE.
       *
       * Which provider mechanism would carry a structured request is unverified, so this transport
       * does not guess one. It refuses the request before every other gate: nothing is sent, no
       * budget unit is spent, and no text answer is quietly substituted for the object that was
       * asked for. The text request body below is untouched — a request without the field is
       * exactly the request every released caller sends.
       */
      if (request.structuredOutput !== undefined) {
        throw new ModelConnectivityError(
          "transport-unavailable",
          "Structured output is not available on the live transport pending provider acceptance.",
        );
      }
      const webSearch = request.webSearch;
      if (
        webSearch !== undefined &&
        !(Number.isInteger(webSearch.maxUses) && webSearch.maxUses >= 1 && webSearch.maxUses <= WEB_SEARCH_MAX_USES_CEILING)
      ) {
        throw new ModelConnectivityError(
          "output-bound-exceeded",
          `A web-search request may make 1 to ${WEB_SEARCH_MAX_USES_CEILING} searches.`,
        );
      }
      if (request.maxTokens > MAX_LIVE_OUTPUT_TOKENS) {
        throw new ModelConnectivityError(
          "output-bound-exceeded",
          `Requested output tokens exceed the live budget of ${MAX_LIVE_OUTPUT_TOKENS}.`,
        );
      }
      if (calls >= maxCalls) {
        throw new ModelConnectivityError("transport-call-limit", "This transport instance has already made its live call.");
      }
      /* AP-3 — a unit prepaid at admission is this send's unit; otherwise it is taken here. */
      if (prepaid) {
        prepaid = false;
      } else if (!budget.attempt()) {
        throw liveBudgetExhaustedError();
      }
      calls += 1;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), webSearch && config.timeoutMs === undefined ? LIVE_WEB_SEARCH_TIMEOUT_MS : timeoutMs);
      let response: { ok: boolean; status: number; json(): Promise<unknown> };
      const dispatch = (key: string) =>
        doFetch(ANTHROPIC_MESSAGES_URL, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": key,
            "anthropic-version": ANTHROPIC_VERSION,
          },
          body: JSON.stringify({
            model: request.model,
            system: request.system,
            max_tokens: request.maxTokens,
            messages: request.messages.map((message) => ({ role: message.role, content: message.content })),
            ...(webSearch ? { tools: [{ type: WEB_SEARCH_TOOL_VERSION, name: "web_search", max_uses: webSearch.maxUses }] } : {}),
            ...(request.answerSchema ? { output_config: { format: { type: "json_schema", schema: request.answerSchema } } } : {}),
          }),
          signal: controller.signal,
        });
      try {
        /* P5 BYOK B4 — a tenant transport sends ONLY with the tenant's key; it has no other to fall back to. */
        response = tenantCredential ? await tenantCredential.withApiKey(dispatch) : await dispatch(apiKey!);
      } catch (error) {
        /* The tenant key could not be opened: its own typed refusal, nothing was sent. */
        if (error instanceof ModelConnectivityError) throw error;
        // Abort → timeout; anything else → unreachable. Neither proves receipt. The raw error never surfaces.
        const aborted = error instanceof Error && error.name === "AbortError";
        throw new ModelConnectivityError(aborted ? "timeout" : "provider-unreachable");
      } finally {
        clearTimeout(timer);
      }

      if (!response.ok) throw mapStatus(response.status, await hasBillingErrorType(response));

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new ModelConnectivityError("malformed-response", "Provider returned a non-JSON body.");
      }
      return toTransportResponse(payload, request.model, webSearch !== undefined);
    },
    /* AP-3 — see `prepayLiveDispatch`: takes this instance's one unit now, or refuses. */
    [PREPAY_LIVE_DISPATCH](): boolean {
      if (prepaid || calls >= maxCalls || !budget.attempt()) return false;
      prepaid = true;
      return true;
    },
  };
  return transport;
}
