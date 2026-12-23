/*
 * heby-commands/plan-intent.ts — NATURAL-LANGUAGE ACTION PLANNING: reaching `/plan` without the slash.
 *
 * PURE. No I/O, no model. Three deterministic decisions:
 *
 *   recognizePlanIntent      on the client, BEFORE the conversation path: does the message MENTION
 *                            planning? If so the person is asked what they want.
 *   planRouteOf              once they have chosen a plan: can it be made, or is it about a work domain?
 *   resolvePlanDepartment    on the server, inside the `/plan` read: which of THIS organization's
 *                            recorded departments does the message name? Answered by Organization
 *                            Authority's structure, never by guessing from the words.
 *
 * ── HEBY ASKS, IT DOES NOT GUESS (Director decision, 2026-12-23) ─────────────
 *
 * Whether a sentence asks for a plan, talks about one or only quotes one cannot be read reliably
 * from its words: three review rounds each found ordinary sentences that a rule sent to the wrong
 * place. So nothing here decides that. A message that mentions planning gets one question: chat, a
 * plan, or a plan with AI. Until the person answers, nothing is read and no model is called. `/plan`
 * is the way to plan without being asked.
 *
 * The phrases below only decide whether the question is worth asking. One too many costs a click; one
 * missing leaves the message in ordinary chat, where every message goes anyway. Quoted text, code and
 * `>` lines are someone else's words and do not raise it. Turkish typed without its letters
 * ("aksiyon plani") counts the same.
 *
 * ── A WORK DOMAIN IS NOT A DEPARTMENT ────────────────────────────────────────
 *
 * A plan about a WORK DOMAIN is refused with the reason: `/plan` filters by department only.
 */
import type { OrganizationStructure } from "@/features/organization-authority/contracts";

export type PlanIntent = "none" | "ask";

/** Lowercase without the Turkish dotted-İ artefact ("İ".toLowerCase() is "i" + a combining dot). */
const fold = (text: string) => text.replace(/İ/g, "i").toLowerCase();
/** Folded further to plain letters, so "aksiyon planı" and "aksiyon plani" read the same. */
const plain = (text: string) => fold(text).normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i");
/** A phrase that starts at a word edge. */
const phrase = (source: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})`, "u");

const PLANNING = [
  /* "is plan…" needs a Turkish ending: without its letters "iş" is the English "is". */
  phrase("(?:aksiyon|eylem|calisma) ?plan|is ?plan[il]"),
  phrase("plan\\p{L}*\\s+(?:(?:bana|bize|bir)\\s+)?(?:hazirla|olustur|cikar|yap(?!ay))"),
  phrase("oncelik\\p{L}*\\s+(?:\\p{L}+\\s+)?belirle|onceliklendir"),
  phrase("plan\\p{L}*\\s+(?:ist[ei]|lazim|gerek|ihtiyac|oner)"),
  phrase("planla(?:(?!\\p{L})|r mis|yal|yab|sana|mak iste|mam)"),
  phrase("(?:make|prepare|create|build|write|draft|generate|develop|need|want|like|suggest|propose|(?:give|show) (?:me|us)|put together|come up with) (?:(?:me|us) )?(?:an?|the|our|my|some) (?:[\\p{L}'’-]+ ){0,3}plan(?!\\p{L})"),
  phrase("(?:action|work)[ -]plan|set (?:the |our )?priorities|plan of action|plan (?:the |our )?(?:[\\p{L}'’-]+ )?work|plan (?:this|next|the|our) (?:week|month|quarter|sprint)|prioriti[sz]e"),
];
/** Open questions: about planning only beside an organizational-work word. */
const OPEN_QUESTION = phrase("ne yapmaliyiz|ne yapmamiz gerek|what should we do");
const ORGANIZATIONAL_WORK = phrase("departman|department|is(?:ler\\p{L}*)?(?!\\p{L})|work(?!\\p{L})");
const WORK_DOMAIN = phrase("work ?domain|is alan|domain");

/* Each pattern stops at its own opening mark, so a long run of unclosed quotes stays linear. */
const QUOTED = [/```(?:(?!```)[\s\S])*(?:```|$)/g, /"[^"]*"/g, /“[^“”]*”/g, /„[^„“”]*[“”]/g, /«[^«»]*»/g, /^\s*>.*$/gm];
const ownWords = (message: string) => plain(QUOTED.reduce((text, pattern) => text.replace(pattern, " "), message)).replace(/\s+/g, " ");

/** Does the message mention planning, so that the person is asked what they want? */
export function recognizePlanIntent(message: string): PlanIntent {
  const own = ownWords(message);
  return PLANNING.some((p) => p.test(own)) || (OPEN_QUESTION.test(own) && ORGANIZATIONAL_WORK.test(own)) ? "ask" : "none";
}

/** Once the person has chosen a plan, with or without AI: a work domain cannot be planned for. */
export function planRouteOf(message: string): "plan" | "work-domain" {
  return WORK_DOMAIN.test(ownWords(message)) ? "work-domain" : "plan";
}

export const PLAN_INTENT_TITLE = "Action plan · which department?";
export const PLAN_INTENT_PROVENANCE =
  "Your organization's departments, read now from Organization Authority. Rule-based; no model saw your message.";
export const PLAN_INTENT_WORK_DOMAIN_LINES: readonly string[] = [
  "This reads as an action-planning request about a work domain.",
  "An action plan is scoped by department only; a work domain is not a department, so Hebun did not treat it as one.",
  "Name a department instead, or type /plan for the whole organization. Nothing was read, sent or changed.",
];

export type PlanDepartmentResolution =
  | { readonly kind: "resolved"; readonly name: string }
  | { readonly kind: "ambiguous"; readonly names: readonly string[] }
  | { readonly kind: "unnamed"; readonly names: readonly string[] }
  | { readonly kind: "unavailable" };

/** Words of a text, with a Turkish suffix after an apostrophe dropped ("Engineering'deki" → "engineering"). */
const words = (text: string) => fold(text).replace(/['’]\p{L}*/gu, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);

const containsRun = (haystack: readonly string[], needle: readonly string[]) =>
  needle.length > 0 && haystack.some((_, i) => needle.every((word, j) => haystack[i + j] === word));

/**
 * The department the message names, from this organization's departments in service. A name counts
 * only when it appears whole, as consecutive words. Two departments named → ambiguous; none →
 * unnamed. Neither case is guessed past: the person is asked.
 */
export function resolvePlanDepartment(message: string, structure: OrganizationStructure): PlanDepartmentResolution {
  if (structure.status !== "available") return { kind: "unavailable" };
  const inService = structure.departments.filter((d) => d.inService);
  const said = words(message);
  const named = inService.filter((d) => containsRun(said, words(d.name)) || containsRun(said, words(d.slug)));
  if (named.length === 1) return { kind: "resolved", name: named[0]!.name };
  if (named.length > 1) return { kind: "ambiguous", names: named.map((d) => d.name) };
  return { kind: "unnamed", names: inService.map((d) => d.name) };
}

/** What Heby says when the department is not settled. Nothing is planned, read further or changed. */
export function planClarificationLines(resolution: Exclude<PlanDepartmentResolution, { kind: "resolved" }>): readonly string[] {
  if (resolution.kind === "unavailable") {
    return [
      "This reads as an action-planning request, but this organization's departments could not be read right now.",
      "Hebun does not guess a department, so no plan is shown. Nothing was changed.",
    ];
  }
  const list = (names: readonly string[]) => names.map((name) => `"${name}"`).join(", ");
  const head =
    resolution.kind === "ambiguous"
      ? `This reads as an action-planning request, and it names more than one department: ${list(resolution.names)}.`
      : "This reads as an action-planning request, but it names none of this organization's departments in service.";
  const known =
    resolution.kind === "unnamed"
      ? resolution.names.length > 0
        ? [`Departments in service: ${list(resolution.names)}.`]
        : ["This organization has recorded no department in service."]
      : [];
  return [head, ...known, "Say which department to plan for, or type /plan for the whole organization. Nothing was read further or changed."];
}
