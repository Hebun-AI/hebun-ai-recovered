/* TASK-OUTPUT-1 — the provider's side of a draft check, for tests that capture the wire. */
import { DRAFT_CHECK_INSTRUCTIONS } from "../../src/features/agent-draft-check/check-draft.server";

/** The provider's closed answer; `claims` true or false, or any other value to put in the place of the kind. */
export const verdictAnswer = (claims: unknown, delivers: unknown = "yes", gaps: unknown = [], more: object = {}): string =>
  JSON.stringify({ closest: "The first words", kind: claims === true ? "completed-act" : claims === false ? "how-it-works" : claims, delivers, gaps, ...more });
export const SUFFICIENT = verdictAnswer(false);

/** Whether this request body is a draft check, and not the draft itself. */
export const isDraftCheck = (body: string): boolean => body.includes(JSON.stringify(String(DRAFT_CHECK_INSTRUCTIONS).slice(0, 80)).slice(1, -1));

export const draftCheckAnswer = (text: string = SUFFICIENT) => ({
  ok: true,
  status: 200,
  json: async () => ({ id: "msg_check", model: "claude-haiku-4-5-20251001", content: [{ type: "text", text }], stop_reason: "end_turn", usage: { input_tokens: 700, output_tokens: 20, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }),
});
