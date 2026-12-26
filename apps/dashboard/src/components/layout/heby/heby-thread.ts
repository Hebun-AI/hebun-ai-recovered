/*
 * heby-thread.ts — pure thread composition (H1C). No React, no actions, no authority.
 *
 * Composes the rendered `turns` from the DURABLE messages (the sole transcript authority) plus,
 * only when the latest answer was not durably saved, a single ephemeral session-only turn. A
 * richer provider-state provenance is attached to the newest Heby turn; restored history shows
 * provenance from its own durable origin/transport. No database id is ever placed into rendered
 * content — ids are React keys only.
 *
 * KR5 — a restored Heby turn now carries the evidence RECORDED WITH IT. Which set is shown is
 * decided here and nowhere else: a historical turn shows its own stored rows, and only the turn
 * that is this session's latest answer shows the live set.
 */
import type { HebyRuntimeResponse, HebySourceEvidenceGroup } from "@/features/heby-runtime";
import type { RetrievalEvidenceSet } from "@/features/knowledge-retrieval";
import type { ModelDisclosureView } from "@/features/heby-runtime/model-disclosure";
import type { HebyTurnView } from "./heby-turns";
import { describeMessageProvenance, deriveLatestProvenance } from "./heby-provenance";

/** The minimal durable-message shape the thread needs (a superset arrives from the loader). */
export interface ThreadMessage {
  readonly id: string;
  readonly role: string;
  readonly content: string;
  readonly origin?: string | null;
  readonly transport?: string | null;
  /** KR5 — the historical evidence stored with this message, when retrieval ran for it. */
  readonly knowledgeEvidence?: RetrievalEvidenceSet;
  /**
   * G6D/G7 — the NON-KNOWLEDGE citations recorded with this message.
   *
   * G6D made these durable and the conversation loader has returned them since; they were dropped
   * here, and only here, because this shape did not declare them. The consequence was visible and
   * wrong: a reloaded answer that cited its tenant's own Governance record displayed "evidence
   * details were not retained", while the rows sat unread in `heby_answer_source_evidence`.
   */
  readonly sourceEvidence?: readonly HebySourceEvidenceGroup[];
  /** HEBY-GROUNDED-CONVERSATION-1 — what the model received, from the recorded EAI decision. */
  readonly modelDisclosure?: ModelDisclosureView;
}

export interface LatestTurn {
  readonly userText: string;
  readonly response: HebyRuntimeResponse;
  readonly durable: boolean;
}

/**
 * The saved exchange, for when the conversation could not be read back. Without it the previous answer
 * would stand on screen, and be read aloud, as the newest one.
 */
export function withLatestExchange(messages: readonly ThreadMessage[], latest: LatestTurn): readonly ThreadMessage[] {
  const id = crypto.randomUUID();
  return [
    ...messages,
    { id: `${id}:user`, role: "user", content: latest.userText },
    { id: `${id}:heby`, role: "assistant", content: latest.response.body.join("\n") },
  ];
}

export function buildTurns(
  messages: readonly ThreadMessage[],
  latest: LatestTurn | null,
): readonly HebyTurnView[] {
  const turns: HebyTurnView[] = messages.map((message) => {
    const isHeby = message.role !== "user";
    return {
      key: message.id,
      role: isHeby ? "heby" : "user",
      content: message.content,
      provenance: isHeby ? describeMessageProvenance(message.origin, message.transport) : null,
      durable: true,
      /*
       * Every restored Heby turn starts HISTORICAL, and only the one that is this session's latest
       * answer is cleared below.
       *
       * KR4 used this to say "not retained", because nothing was stored and re-running retrieval
       * would have returned today's records rather than the ones that produced this text. KR5
       * stores them, so the flag now means something stronger: the evidence below is what was
       * recorded WITH this answer, not what Knowledge holds today. The turn stays historical
       * precisely BECAUSE it carries evidence — the framing is what stops a preserved snapshot
       * from being read as a current-state claim.
       */
      historical: isHeby ? true : undefined,
      ...(isHeby && message.knowledgeEvidence
        ? { knowledgeEvidence: message.knowledgeEvidence }
        : {}),
      /*
       * The recorded citations travel with the turn they belong to. They stay HISTORICAL for the
       * same reason the Knowledge set does: these are the label, detail and standing as they stood
       * when this answer was given, and the record they point at may since have changed or gone.
       */
      ...(isHeby && message.sourceEvidence && message.sourceEvidence.length > 0
        ? { sourceEvidence: message.sourceEvidence }
        : {}),
      /* Every Heby turn says what the model received — or that the record is not available. */
      ...(isHeby ? { modelDisclosure: message.modelDisclosure ?? { status: "unavailable" as const } } : {}),
    };
  });

  // The newest durable Heby turn IS the latest answer: attach its evidence + richer provenance.
  if (latest?.durable) {
    for (let i = turns.length - 1; i >= 0; i--) {
      if (turns[i]!.role === "heby") {
        turns[i] = {
          ...turns[i]!,
          provenance: deriveLatestProvenance(latest.response),
          evidence: latest.response.evidence.map((e) => ({ sourceClass: e.sourceClass, recordRef: e.recordRef })),
          knowledgeEvidence: latest.response.knowledgeEvidence,
          /*
           * G7. Assigned from the RESPONSE, not left as whatever the reload replayed, so the live
           * turn and the reloaded turn are demonstrably the same value rather than two values that
           * happen to match. They cannot differ: the response field and the stored rows are the
           * same projection over the same resolutions (see `toResponseSourceEvidence`).
           */
          sourceEvidence: latest.response.sourceEvidence,
          historical: false,
          limitations: latest.response.limitations,
        };
        break;
      }
    }
  }

  // Persistence not configured/failed: show the latest turn for this session only (never durable).
  if (latest && !latest.durable) {
    turns.push({ key: "ephemeral-user", role: "user", content: latest.userText, durable: false });
    turns.push({
      key: "ephemeral-heby",
      role: "heby",
      content: latest.response.body.join("\n"),
      provenance: deriveLatestProvenance(latest.response),
      durable: false,
      evidence: latest.response.evidence.map((e) => ({ sourceClass: e.sourceClass, recordRef: e.recordRef })),
      knowledgeEvidence: latest.response.knowledgeEvidence,
      /*
       * A non-durable turn shows the same citations a durable one would — the answer really did
       * cite them. What it must NOT claim is that they were recorded, and it does not: `durable:
       * false` above already prints "not saved — shown for this session only".
       */
      sourceEvidence: latest.response.sourceEvidence,
      historical: false,
      limitations: latest.response.limitations,
      /*
       * HEBY-GROUNDED-CONVERSATION-1 — an unsaved answer has no stored correlation to read a decision
       * by, so where a model was asked the record is UNAVAILABLE here, never guessed from the response.
       */
      modelDisclosure: latest.response.modelInvocationAttempted
        ? { status: "unavailable" }
        : { status: "no-invocation-recorded" },
    });
  }

  return turns;
}
