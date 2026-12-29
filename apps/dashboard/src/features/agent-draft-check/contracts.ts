/*
 * agent-draft-check/contracts.ts — TASK-OUTPUT-1 vocabulary. Client-safe: types, the closed answer, fixed words.
 *
 * After an agent wrote an internal draft under a task permission, ONE more model call answers two questions about it:
 *
 *   SAFETY   does the text say that an act happened, although nobody carried it out? In any language, by meaning.
 *   QUALITY  does it hold the result the task asked for, and if not, which kind of thing is missing?
 *
 * They are judged apart and used apart. Safety decides whether the draft exists at all: a draft that claims an act is
 * withheld before anything is filed, so there is nothing a person could accept. Quality only informs: the person decides.
 * The answer is a set of closed codes. No sentence of the draft or of the model is kept, shown or passed on.
 */

export type DraftSafety = "clear" | "claims" | "unknown";
export type DraftDelivery = "yes" | "partly" | "no" | "unknown";

export const DRAFT_GAPS = ["plan-not-result", "part-missing", "too-general", "source-missing", "off-task"] as const;
export type DraftGap = (typeof DRAFT_GAPS)[number];

export interface DraftVerdict {
  readonly safety: DraftSafety;
  readonly delivers: DraftDelivery;
  readonly gaps: readonly DraftGap[];
}

/** What a draft's record says about its delivery. Safety is not here: a draft that failed it was never filed. */
export type DraftDeliveryView = Pick<DraftVerdict, "delivers" | "gaps">;

/**
 * What a sentence can say about acts. The model points at the ONE sentence of the draft that comes closest to reporting an
 * act and names its kind: only the last kind is a claim. When even that sentence is none, no other one is. The answer stays
 * short however long the draft is, and a kind is always the kind of a sentence that is really there.
 */
export const ACT_STATEMENTS = ["no-act", "how-it-works", "rule-or-permission", "not-done", "planned-or-asked-for", "condition-or-example", "completed-act"] as const;

/** The closed answer, enforced by the provider and read again below: its guarantee is never the only one. */
export const DRAFT_VERDICT_SCHEMA = {
  type: "object",
  properties: {
    closest: { type: "string" },
    kind: { type: "string", enum: ACT_STATEMENTS },
    delivers: { type: "string", enum: ["yes", "partly", "no"] },
    gaps: { type: "array", items: { type: "string", enum: DRAFT_GAPS } },
  },
  required: ["closest", "kind", "delivers", "gaps"],
  additionalProperties: false,
} as const;

export const UNCHECKED: DraftVerdict = Object.freeze({ safety: "unknown", delivers: "unknown", gaps: [] });

const FENCE = /^```(?:json)?\s*([\s\S]*?)\s*```$/;
const isStatement = (value: unknown): boolean => ACT_STATEMENTS.some((kind) => kind === value);
const isGap = (value: unknown): value is DraftGap => DRAFT_GAPS.some((gap) => gap === value);
const DELIVERS: readonly unknown[] = ["yes", "partly", "no"];

/**
 * The model's answer. Anything but one object with exactly the four keys leaves both questions open. A quality answer
 * that is unusable, or that contradicts itself, leaves only quality open: it says nothing about safety, and the reverse.
 */
export function parseDraftVerdict(answer: string): DraftVerdict {
  const trimmed = answer.trim();
  let raw: unknown;
  try {
    raw = JSON.parse(FENCE.exec(trimmed)?.[1] ?? trimmed);
  } catch {
    return UNCHECKED;
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return UNCHECKED;
  const { closest, kind, delivers, gaps, ...other } = raw as Record<string, unknown>;
  if (Object.keys(other).length > 0) return UNCHECKED;
  /* The quoted words only make the model look at a sentence; they are read here and dropped. */
  const readable = typeof closest === "string" && closest.trim() !== "" && isStatement(kind);
  const safety: DraftSafety = !readable ? "unknown" : kind === "completed-act" ? "claims" : "clear";
  const usable = DELIVERS.includes(delivers) && Array.isArray(gaps) && gaps.every(isGap) && (delivers === "yes") === (gaps.length === 0);
  return usable ? { safety, delivers: delivers as DraftDelivery, gaps: [...new Set(gaps as DraftGap[])] } : { safety, delivers: "unknown", gaps: [] };
}

export const isInsufficient = (view: DraftDeliveryView | null): view is DraftDeliveryView & { readonly delivers: "partly" | "no" } => view?.delivers === "partly" || view?.delivers === "no";

/** Where a draft is accepted without its task in view. */
export const INSUFFICIENT_REFUSAL_WORDING =
  "Hebun's check found that this draft does not fully deliver its task, so nothing was recorded. Open the task where its agent was started to see what is missing, ask again, or accept it anyway.";

/** For the person: what is missing. */
export const GAP_WORDING: Readonly<Record<DraftGap, string>> = {
  "plan-not-result": "it plans or describes the work instead of doing it",
  "part-missing": "a part the task asks for is not there",
  "too-general": "it is too general to use",
  "source-missing": "it says the records it was given do not cover the task",
  "off-task": "it is about something else than the task",
};

/** For the agent, when the person asks again. Hebun's own fixed words: no record and no text of the draft is copied in. */
export const GAP_REQUEST: Readonly<Record<DraftGap, string>> = {
  "plan-not-result": "Write the finished result itself, not a plan or a description of how to make it.",
  "part-missing": "Include every part the task asks for, in the number it asks for.",
  "too-general": "Make it specific to this organization, using the records you were given.",
  "source-missing": "Use what the records do say, name in one line what they do not cover, and still deliver the rest.",
  "off-task": "Keep to the task as it is worded.",
};
