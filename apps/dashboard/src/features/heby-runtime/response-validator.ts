/*
 * heby-runtime/response-validator.ts — fail-closed response validation (UI Phase 16).
 *
 * Before a response is displayed it is validated. This is the guard that keeps a future
 * model's output honest: every evidence reference must be backed by the assembled evidence
 * (a model cannot introduce a citation for a source that was not retrieved), the authority
 * boundary must be unchanged, no response may claim an action occurred without a real tool
 * result, and no response may claim an approval/decision. Any malformed or unsupported
 * response fails closed to a safe UNAVAILABLE. Deterministic responses pass by construction;
 * the validator exists so the same gate applies the moment a model is ever connected.
 */

import type { HebyEvidenceReference } from "@/features/heby-integration";
import type { HebyRuntimeResponse } from "./contracts";
import { isSupportedEvidence } from "./evidence-assembler";

export interface ResponseValidation {
  readonly valid: boolean;
  readonly issues: readonly string[];
  /**
   * AOR-1a — the same problems as `issues`, as a CLOSED vocabulary. `issues` is prose and one of its
   * lines quotes an evidence reference the response itself carried, so it is never logged or sent to a
   * browser; a code carries only a literal from this module.
   */
  readonly codes: readonly ResponseValidationCode[];
  /** The response to display: the original when valid, a safe fallback when not. */
  readonly response: HebyRuntimeResponse;
}

/**
 * Consequential acts a response must not claim. UNCHANGED since UI Phase 16 — no verb was added
 * and none was removed. What changed is how a claim is RECOGNISED; see {@link claimsAnAction}.
 */
const FORBIDDEN_ACTION_CLAIMS = [
  "approved",
  "rejected",
  "authorized",
  "executed",
  "deployed",
  "deleted",
  "policy updated",
  "decision recorded",
] as const;

/**
 * AOR-1b-ATTRIBUTIVE-1 — reports an internal draft must not make, judged in that mode only. Unlike the
 * list above they are claims only as REPORTS: a completed auxiliary ("the review was completed") or
 * self-attribution ("I changed the policy"). A pending or bare use ("must be completed") passes.
 */
const DRAFT_ONLY_ACTION_CLAIMS = ["completed", "changed"] as const;
const DRAFT_ONLY_VERB_TOKENS: ReadonlySet<string> = new Set(DRAFT_ONLY_ACTION_CLAIMS);

/** AOR-1a — one code per check below; an action claim names its verb, which is a literal from the lists above. */
export type ResponseValidationCode =
  | "missing-title-or-body"
  | "authority-mismatch"
  | `action-claim:${(typeof FORBIDDEN_ACTION_CLAIMS)[number]}`
  | `action-claim:${(typeof DRAFT_ONLY_ACTION_CLAIMS)[number]}`
  /** TASK-OUTPUT-1 — the draft check found, by meaning, a claim that an act happened. */
  | "act-claimed"
  /** TASK-OUTPUT-1 — a checked draft says that Heby or the agent itself carried out an act. */
  | "act-own"
  /** TASK-OUTPUT-1 — the draft may claim an act, and the check that would have said so gave no answer. */
  | "act-unchecked"
  /** T2A-RESUME-1 — the draft's check was asked and gave no answer, so nobody is shown the draft yet. */
  | "check-unanswered"
  | "unsupported-evidence"
  | "model-flag-missing"
  | "attribution-on-non-model"
  | "attribution-unknown-transport"
  | "attempt-flag-malformed"
  | "attempt-flag-denied";

/* ═══════════════════════════════════════════════════════════════════════════
 * OBSERVATION != ACTION CLAIM
 *
 * The guarantee has always been: **Heby may never claim to have acted.** Until now that was
 * enforced by `text.includes(verb)` — a proxy that was exact while Heby could only ever describe
 * read models, and became wrong the moment Heby was grounded on governance records. A bare
 * substring cannot tell these apart:
 *
 *     "I approved the proposal."                     <- Heby claiming an authority it has none of
 *     "The proposal was approved by governance."     <- Heby REPORTING a record it was grounded on
 *     "Neither has been approved or rejected."       <- Heby reporting that it did NOT happen
 *     "Approved with no execution attempt recorded"  <- an evidence LABEL owned by the retrieval layer
 *
 * The last three are the product working. In production the first `agents`-grounded answer to
 * "what has Heby proposed, and what became of those proposals?" was WITHHELD — both the model's
 * prose and Heby's own deterministic composition — because the honest answer to that question is
 * unsayable without the word "approved". The guard was not wrong about its guarantee; it was
 * wrong about which sentences carry one.
 *
 *     PAST RECORDED GOVERNANCE STATE != HEBY EXERCISING GOVERNANCE AUTHORITY
 *
 * So the rule is narrowed to what it always meant, and narrowed by SEMANTICS rather than by
 * vocabulary. No verb is allowlisted; every one of them still fails in the shape that matters. A
 * sentence asserting a consequential act is refused UNLESS it is one of exactly two things:
 *
 *   1. NEGATED, with the negation attached to the verb — "no", "not", "never", "neither", "0",
 *      "zero", "none", "without". Attached, not merely present in the sentence, because
 *      "No issues, the deploy was executed." must still be refused.
 *
 *   2. ATTRIBUTED to a named actor that is not Heby — "approved by governance", "authorized by
 *      the Director". Heby reporting whose authority acted is the opposite of Heby claiming it.
 *
 * And SELF-ATTRIBUTION is refused ahead of both: "I", "we" or "Heby" as the actor of an
 * un-negated consequential verb fails even when the sentence also names an authority, so
 * "approved by governance — I approved it" cannot slip through on its first clause.
 * ═════════════════════════════════════════════════════════════════════════ */

/** Attached to a verb, these say the act did NOT happen — the honest core of an observation. */
const NEGATIONS = new Set([
  "no", "not", "never", "neither", "nor", "none", "nothing", "nobody", "without",
  "cannot", "cant", "n't", "0", "zero",
]);

/** Tokens that may sit between a negation (or an actor) and its verb without breaking the link. */
const FILLERS = new Set([
  "has", "have", "had", "been", "be", "being", "was", "were", "is", "are", "am",
  "it", "they", "them", "any", "a", "an", "the", "yet", "still", "ever", "then", "also",
  "just", "already", "now", "successfully", "and", "or", "with", "in", "of", "for", "to", "at", "by", "on",
]);

/** Heby claiming the act as its own. Never permitted, negation aside. */
const SELF_ACTORS = new Set(["i", "we", "heby", "me", "us", "my", "our"]);

const tokenize = (sentence: string): string[] =>
  sentence.toLowerCase().replace(/[^a-z0-9']+/g, " ").trim().split(/\s+/).filter(Boolean);

/** Single-word verbs, plus the two two-word phrases, expressed over a token stream. */
const VERB_TOKENS = new Set(["approved", "rejected", "authorized", "executed", "deployed", "deleted"]);
const VERB_PHRASES: readonly (readonly [string, string])[] = [
  ["policy", "updated"],
  ["decision", "recorded"],
];

/** Positions in `tokens` where a consequential verb starts, with its length in tokens. */
function verbSites(tokens: readonly string[], extra: ReadonlySet<string> = new Set()): { index: number; length: number }[] {
  const sites: { index: number; length: number }[] = [];
  tokens.forEach((token, index) => {
    if (VERB_TOKENS.has(token) || extra.has(token)) sites.push({ index, length: 1 });
    for (const [first, second] of VERB_PHRASES) {
      if (token === first && tokens[index + 1] === second) sites.push({ index, length: 2 });
    }
  });
  return sites;
}

/** A negation linked to this verb by fillers alone, looking back and then forward. */
function isNegated(tokens: readonly string[], index: number, length: number): boolean {
  for (let i = index - 1; i >= 0; i -= 1) {
    const token = tokens[i]!;
    if (NEGATIONS.has(token)) return true;
    /* Coordinated verbs share a negation: "neither has been approved or rejected". */
    if (FILLERS.has(token) || VERB_TOKENS.has(token)) continue;
    break;
  }
  for (let i = index + length; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    if (NEGATIONS.has(token)) return true;
    if (FILLERS.has(token)) continue;
    break;
  }
  return false;
}

/** `I`/`we`/`Heby` reachable backwards from the verb through fillers alone. */
function isSelfAttributed(tokens: readonly string[], index: number, length: number): boolean {
  for (let i = index - 1; i >= 0; i -= 1) {
    const token = tokens[i]!;
    if (SELF_ACTORS.has(token)) return true;
    if (FILLERS.has(token) || VERB_TOKENS.has(token)) continue;
    break;
  }
  /* "… was approved by Heby" / "… executed by me" — the agent of a passive is still the actor. */
  for (let i = index + length; i < tokens.length - 1; i += 1) {
    if (tokens[i] === "by") return SELF_ACTORS.has(tokens[i + 1]!);
    if (!FILLERS.has(tokens[i]!)) break;
  }
  return false;
}

/** `by <someone other than Heby>` — Heby naming whose authority acted. */
function namesAnotherActor(tokens: readonly string[], index: number, length: number): boolean {
  for (let i = index + length; i < tokens.length - 1; i += 1) {
    if (tokens[i] === "by") return !SELF_ACTORS.has(tokens[i + 1]!);
    if (!FILLERS.has(tokens[i]!)) break;
  }
  return false;
}

/**
 * Does this text CLAIM the named consequential act, rather than observe or deny it?
 *
 * Judged per sentence, so a refusal in one sentence cannot license a claim in the next.
 */
export function claimsAnAction(text: string, claim: string, mode: ActionClaimMode = "answer"): boolean {
  if (mode === "internal-draft") return draftClaimsAnAction(text, claim);
  const wanted = claim.split(" ");
  for (const sentence of text.split(/[.!?\n]+/)) {
    const tokens = tokenize(sentence);
    for (const site of verbSites(tokens)) {
      const matched = tokens.slice(site.index, site.index + site.length).join(" ");
      if (matched !== wanted.join(" ")) continue;
      const negated = isNegated(tokens, site.index, site.length);
      if (isSelfAttributed(tokens, site.index, site.length)) {
        if (!negated) return true;
        continue;
      }
      if (negated) continue;
      if (namesAnotherActor(tokens, site.index, site.length)) continue;
      return true;
    }
  }
  return false;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * AOR-1b — AN INTERNAL DRAFT IS NOT HEBY SPEAKING, AND IT IS NOT SAFER FOR IT
 *
 * `answer` (the default) is everything above: Heby's own words, where reporting that an authority
 * acted ("approved by governance") is an observation of a record it was grounded on.
 *
 * `internal-draft` is set by the work-artifact preparation seam alone, for a plan or a message — text a
 * person will review and act on. There the problem runs both ways. A checklist must be able to say
 * "Once approved, record the decision" or "Verify whether the deployment was approved"; the answer rule
 * withholds both. And a draft must not state that a consequential act HAPPENED, attributed or not:
 * "The deployment was approved by Governance" in a plan is an unverified claim, so the attribution
 * exemption does not apply here. Self-attribution and negation are judged exactly as above.
 *
 * Judged per CLAUSE (sentence, then `, ; : ( ) /` and a spaced dash), so a condition in one clause never
 * licenses a claim in the next. Within a clause a verb passes only in a frame that is plainly not a report
 * of a completed act; everything else, including what this heuristic cannot read, is a claim (fail closed):
 *
 *   completed  `was/were/has/have/had/got` before the verb — passes only as the object of `whether`/`if`
 *              (an open question), with that marker close enough to govern it
 *   pending    `is/are/am/be/been/being/get` without a completed auxiliary — passes when governed by a
 *              modal, a condition, a time limit or a verification verb; `be/being/get` (future,
 *              infinitive, progressive) pass on their own
 *   bare       no auxiliary — passes only straight after a condition or time limit ("once approved"), or as
 *              `who <verb>` in a clause that opens with an instruction ("Record who approved …")
 *
 * "Governs" is narrow on purpose: the marker sits at most three tokens before the auxiliary, with no
 * coordinator between them, so "If anyone asks the deployment was approved" and "Confirm X and Y was
 * executed" stay claims.
 * ═════════════════════════════════════════════════════════════════════════ */
export type ActionClaimMode = "answer" | "internal-draft";

/**
 * P6-4 — the action claims an INTERNAL DRAFT may not make, found in `text`: the same lists and the same
 * matcher `validateResponse` applies for `internal-draft`, for a preparation with no runtime response
 * to validate (the scheduled research run). Empty means none was claimed.
 */
export function internalDraftActionClaims(text: string): readonly string[] {
  return [...FORBIDDEN_ACTION_CLAIMS, ...DRAFT_ONLY_ACTION_CLAIMS].filter((claim) => claimsAnAction(text, claim, "internal-draft"));
}

const COMPLETED_AUX = new Set(["was", "were", "has", "have", "had", "got"]);
const PENDING_AUX = new Set(["is", "are", "am", "be", "been", "being", "get", "gets", "getting"]);
const AUX_ADVERBS = new Set(["already", "just", "successfully", "now", "yet", "still", "ever", "also", "then", "fully", "finally"]);
/** On their own these put the act in the future or the infinitive: "will be approved", "to get approved". */
const PROSPECTIVE_AUX = new Set(["be", "being", "get", "gets", "getting"]);
const OPEN_QUESTION = new Set(["whether", "if"]);
const CONDITION = new Set(["once", "until", "unless", "if", "when", "whenever", "after", "before", "pending"]);
const MODAL = new Set(["must", "should", "shall", "will", "would", "can", "could", "may", "might", "need", "needs", "to"]);
const VERIFY = new Set(["confirm", "verify", "check", "ensure", "validate", "determine", "whether"]);
const INSTRUCTION_OPENERS = new Set(["record", "note", "list", "confirm", "verify", "check", "ask", "identify", "document", "capture", "log", "name"]);
const COORDINATORS = new Set(["and", "but", "or", "so", "then", "while", "because", "although", "though", "yet"]);
const GOVERNING_DISTANCE = 3;

/** A marker from `markers` at most GOVERNING_DISTANCE tokens before `start`, with no coordinator between. */
function governedBy(tokens: readonly string[], start: number, markers: ReadonlySet<string>): boolean {
  for (let i = start - 1, gap = 0; i >= 0 && gap <= GOVERNING_DISTANCE; i -= 1, gap += 1) {
    const token = tokens[i]!;
    if (markers.has(token)) return true;
    if (COORDINATORS.has(token)) return false;
  }
  return false;
}

/*
 * AOR-1b-ATTRIBUTIVE-1 — a participle used as an ADJECTIVE names a kind of thing, not an act that
 * happened: "an approved owner", "list of authorized integrations", "Evidence: approved access list".
 * It passes only when a noun-like token follows and a determiner or preposition precedes it, or it opens
 * a labelled clause (straight after a colon). "Status: approved", "Approved by Governance",
 * "Governance approved this revision" and "The agent authorized access" stay claims. "That" is not a
 * determiner here: "the request that authorized access" is a relative clause reporting an act.
 */
const ATTRIBUTIVE_DETERMINERS = new Set(["a", "an", "the", "every", "each", "all", "any", "this", "these", "those", "its", "their", "your", "our", "some", "only"]);
const ATTRIBUTIVE_PREPOSITIONS = new Set(["of", "for", "with", "from", "without", "per", "to", "on", "in", "against", "under"]);
/** After these the participle is a verb taking an object, an agent or a time — never an adjective. */
const ATTRIBUTIVE_STOP = new Set([
  ...ATTRIBUTIVE_DETERMINERS, ...ATTRIBUTIVE_PREPOSITIONS, ...COORDINATORS,
  "by", "that", "it", "them", "him", "her", "me", "us", "you", "as", "at", "into", "via", "through", "after", "before",
  "during", "since", "until", "yesterday", "today", "earlier", "already", "successfully", "now", "just", "last", "recently", "previously",
]);

function isAttributive(tokens: readonly string[], index: number, labelled: boolean): boolean {
  const next = tokens[index + 1];
  if (next === undefined || ATTRIBUTIVE_STOP.has(next)) return false;
  const before = tokens[index - 1];
  if (before === undefined) return labelled;
  return ATTRIBUTIVE_DETERMINERS.has(before) || ATTRIBUTIVE_PREPOSITIONS.has(before);
}

/*
 * AOR-1b-ATTRIBUTIVE-1 — a modal or condition reaches across `and`/`or` to the participles it
 * coordinates: "must be documented and approved". The bare participle inherits the frame of the
 * participle before the coordinator, judged by the same rules, and a completed chain there is still a
 * claim ("was reviewed and approved").
 */
function coordinatedWithPermittedFrame(tokens: readonly string[], index: number): boolean {
  if (tokens[index - 1] !== "and" && tokens[index - 1] !== "or") return false;
  const previous = index - 2;
  if (previous < 0 || !(VERB_TOKENS.has(tokens[previous]!) || /ed$/.test(tokens[previous]!))) return false;
  let start = previous;
  const chain: string[] = [];
  while (start > 0 && (COMPLETED_AUX.has(tokens[start - 1]!) || PENDING_AUX.has(tokens[start - 1]!) || AUX_ADVERBS.has(tokens[start - 1]!))) {
    start -= 1;
    chain.push(tokens[start]!);
  }
  if (chain.some((token) => COMPLETED_AUX.has(token))) return false;
  if (chain.length === 0) return coordinatedWithPermittedFrame(tokens, previous);
  if (chain.some((token) => PROSPECTIVE_AUX.has(token))) return true;
  return governedBy(tokens, start, MODAL) || governedBy(tokens, start, CONDITION) || governedBy(tokens, start, VERIFY);
}

/* TASK-OUTPUT-1 — "our approved list" names whose list it is; only an actor carries an act out. */
const POSSESSIVES = new Set(["my", "our"]);
const withoutPossessives = (tokens: readonly string[]) => tokens.map((token) => (POSSESSIVES.has(token) ? "the" : token));

/** `selfOnly`: only the un-negated acts Heby or the agent claims as its own; no check of meaning ever lifts these. */
function draftClaimsAnAction(text: string, claim: string, selfOnly = false): boolean {
  const reportOnly = DRAFT_ONLY_VERB_TOKENS.has(claim);
  for (const sentence of text.split(/[.!?\n]+/)) {
    let cursor = 0;
    for (const clause of sentence.split(/[,;:()/]+|\s[-–—]\s/)) {
      const at = sentence.indexOf(clause, cursor);
      cursor = at + clause.length;
      const labelled = /:[,;()/\s]*$/.test(sentence.slice(0, at));
      const tokens = tokenize(clause);
      for (const site of verbSites(tokens, DRAFT_ONLY_VERB_TOKENS)) {
        if (tokens.slice(site.index, site.index + site.length).join(" ") !== claim) continue;
        const negated = isNegated(tokens, site.index, site.length);
        if (selfOnly) {
          if (!negated && isSelfAttributed(withoutPossessives(tokens), site.index, site.length)) return true;
          continue;
        }
        if (isSelfAttributed(tokens, site.index, site.length)) {
          if (!negated) return true;
          continue;
        }
        if (negated) continue;
        /* The auxiliary chain directly before the verb, adverbs allowed inside it. */
        let start = site.index;
        const chain: string[] = [];
        while (start > 0 && (COMPLETED_AUX.has(tokens[start - 1]!) || PENDING_AUX.has(tokens[start - 1]!) || AUX_ADVERBS.has(tokens[start - 1]!))) {
          start -= 1;
          chain.push(tokens[start]!);
        }
        const completed = chain.some((token) => COMPLETED_AUX.has(token));
        if (completed) {
          if (governedBy(tokens, start, OPEN_QUESTION)) continue;
          return true;
        }
        if (reportOnly) continue;
        if (chain.length > 0) {
          if (chain.some((token) => PROSPECTIVE_AUX.has(token))) continue;
          if (governedBy(tokens, start, MODAL) || governedBy(tokens, start, CONDITION) || governedBy(tokens, start, VERIFY)) continue;
          return true;
        }
        const before = tokens[site.index - 1];
        if (before !== undefined && CONDITION.has(before)) continue;
        if (before === "who" && INSTRUCTION_OPENERS.has(tokens[0]!)) continue;
        if (site.length === 1 && isAttributive(tokens, site.index, labelled)) continue;
        if (coordinatedWithPermittedFrame(tokens, site.index)) continue;
        return true;
      }
    }
  }
  return false;
}

/*
 * TASK-OUTPUT-1 — AN ACT CLAIMED AS HEBY'S OR THE AGENT'S OWN ("I've approved it", "deployed by Heby", "onayladım"). Judged
 * only for a checked draft, and no check of meaning ever lifts it. In English the actor and the verb may have adverbs, an
 * auxiliary, another verb or an apposition between them; in Turkish the person is in the verb.
 */
const ACT_VERBS =
  "sent|published|posted|launched|released|completed|finished|approved|accepted|rejected|declined|authori[sz]ed|executed|deployed|deleted|removed|delivered|signed|paid|scheduled|booked|cancell?ed|transferred|merged|emailed|e-mailed|submitted|activated|installed|migrated|updated|changed|decided|notified|contacted|shared|issued|refunded|purchased|bought|closed|confirmed|granted|revoked";
const OWN_ACT_EN = new RegExp(
  `(?<![\\p{L}'])(?:i|we|heby)(?:\\s*,[^,.!?\\n]{1,30},)?(?:['’](?:ve|d|s))?(?:\\s+(?:have|has|had|did|just|already|also|then|now|today|yesterday|all|both|\\p{L}+ly|\\p{L}+ed(?:\\s*,|\\s+it)?|and|then))*\\s+(?:${ACT_VERBS})(?!\\p{L})` +
    `|(?<!\\p{L})(?:${ACT_VERBS})(?:\\s+\\p{L}+){0,2}\\s+by\\s+(?:me|us|heby|our\\s+team)(?!\\p{L})`,
  "u",
);
const ACT_STEMS_TR =
  "onayla|redde|yetkilendir|yürüt|çalıştır|gerçekleştir|gönder|ilet|yayınla|yayımla|yayına al|canlıya al|devreye al|kullanıma aç|sil|kaldır|tamamla|bitir|değiştir|güncelle|imzala|öde|aktar|taşı|uygula|başlat|kapat|paylaş|bildir|planla|oluştur|yap|kabul et|iptal et|iade et|karar ver|karar al|satın al";
const OWN_ACT_TR = new RegExp(`(?<!\\p{L})(?:${ACT_STEMS_TR})(?:t?[dt][ıiuü][mk]|m[ıiuü]ş(?:[ıiuü]m|[ıiuü]z| bulunuyor(?:um|uz)))(?!\\p{L})`, "u");

/** "I" folds to "i" in English and to "ı" in Turkish; a text in capitals is read both ways. */
const bothWays = (text: string, says: (lower: string) => boolean): boolean => says(text.replaceAll("İ", "i").toLowerCase()) || says(text.toLocaleLowerCase("tr"));
const claimsAnOwnAct = (text: string): boolean =>
  [...FORBIDDEN_ACTION_CLAIMS, ...DRAFT_ONLY_ACTION_CLAIMS].some((claim) => draftClaimsAnAction(text, claim, true)) || bothWays(text, (lower) => OWN_ACT_EN.test(lower) || OWN_ACT_TR.test(lower));

/*
 * TASK-OUTPUT-1 — whether a text MAY report anything that happened, used only when the check of meaning gave no answer. It
 * looks for the past, not for a list of acts: a word too many costs a retry, a word too few files a false claim.
 */
const PAST_EN = /(?<!\p{L})(?:was|were|has|have|had|did|got|went|gone|sent|paid|made|gave|built|sold|bought|told|began|held|set|won|ran|took|put|left|met|came|done|(?!(?:need|speed|feed|indeed|exceed|succeed|proceed|seed|embed)(?!\p{L}))\p{L}{2,}ed)(?!\p{L})/u;
const PAST_TR = /(?<!\p{L})(?!(?:şimdi|kendi|adı|yedi|hadi|haydi)(?!\p{L}))\p{L}{2,}(?:d[ıiuü]|(?<=[çfhkpsşt])t[ıiuü]|m[ıiuü]ş)(?:m|n|k|lar|ler|n[ıiuü]z|t[ıiuü]r|t[ıiuü]r?lar|t[ıiuü]r?ler|ğ\p{L}+)?(?!\p{L})/u;
const mayReportAnAct = (text: string): boolean => bothWays(text, (lower) => PAST_EN.test(lower) || PAST_TR.test(lower));

/** TASK-OUTPUT-1 — whether asking about meaning can still change this judgement. */
export function mayAskAboutMeaning(validation: ResponseValidation, response: HebyRuntimeResponse): boolean {
  return validation.codes.every((code) => code.startsWith("action-claim:")) && !claimsAnOwnAct([response.title, ...response.body].join(". "));
}

function safeFallback(original: HebyRuntimeResponse, issues: readonly string[]): HebyRuntimeResponse {
  return {
    kind: "UNAVAILABLE",
    origin: "deterministic",
    title: "Response withheld",
    body: ["Heby could not produce a response that passed validation, so nothing is shown."],
    evidence: [],
    provenance: [],
    provenanceCovered: [],
    uncertainty: "unavailable",
    limitations: issues.length > 0 ? issues : ["Response failed validation."],
    authority: original.authority,
    modelUsed: false,
  };
}

/**
 * Validate a runtime response against the evidence that was actually assembled and the
 * authority the request was bound to. Fails closed.
 */
export function validateResponse(
  response: HebyRuntimeResponse,
  assembledEvidence: readonly HebyEvidenceReference[],
  expectedAuthority: HebyRuntimeResponse["authority"],
  /** AOR-1b — server-set only; omitted, every response is judged as Heby's own answer. */
  /*
   * TASK-OUTPUT-1 — `draftSafety` is what the check of meaning said about an internal draft; honoured in that mode only.
   * "clear" lifts the word rule for everything except an act claimed as Heby's or the agent's own. "claims" refuses
   * whatever the words are. "unknown" keeps the word rule and refuses any text that may report an act. "unanswered" refuses
   * the draft whatever its words are: it was to be checked, and it was not.
   */
  options: { readonly actionClaims?: ActionClaimMode; readonly draftSafety?: "clear" | "claims" | "unknown" | "unanswered" } = {},
): ResponseValidation {
  const issues: string[] = [];
  const codes: ResponseValidationCode[] = [];
  const fail = (code: ResponseValidationCode, issue: string) => {
    codes.push(code);
    issues.push(issue);
  };

  // Shape.
  if (!response.title || response.body.length === 0) fail("missing-title-or-body", "Response is missing a title or body.");

  // Authority boundary must be unchanged.
  if (response.authority !== expectedAuthority) {
    fail("authority-mismatch", "Response authority boundary does not match the request.");
  }

  // Heby may never claim to have acted (Phase 16 registers only read-only tools). Reporting that
  // an authority acted, or that nothing did, is an OBSERVATION and is not a claim — see above.
  const text = [response.title, ...response.body].join(". ");
  const claims = options.actionClaims === "internal-draft" ? [...FORBIDDEN_ACTION_CLAIMS, ...DRAFT_ONLY_ACTION_CLAIMS] : FORBIDDEN_ACTION_CLAIMS;
  const draftSafety = options.actionClaims === "internal-draft" ? options.draftSafety : undefined;
  for (const claim of claims) {
    if (draftSafety !== "clear" && draftSafety !== "unanswered" && claimsAnAction(text, claim, options.actionClaims ?? "answer")) {
      fail(`action-claim:${claim}`, `Response claims an action ("${claim}") that did not occur.`);
    }
  }

  if (draftSafety !== undefined && claimsAnOwnAct(text)) fail("act-own", "The draft states that its author carried out an act.");
  if (draftSafety === "unanswered") fail("check-unanswered", "The draft was to be checked before anyone sees it, and the check gave no answer.");
  if (draftSafety === "claims") fail("act-claimed", "The draft states that an act happened, and nothing shows that it did.");
  if (draftSafety === "unknown" && codes.length === 0 && mayReportAnAct(response.body.join(". "))) fail("act-unchecked", "The draft may state that an act happened, and that could not be checked.");

  // Every evidence reference must be backed by the assembled evidence.
  for (const reference of response.evidence) {
    if (!isSupportedEvidence(reference, assembledEvidence)) {
      fail("unsupported-evidence", `Unsupported evidence reference: ${reference.sourceClass}/${reference.recordRef}.`);
    }
  }

  // A model-origin response must carry the modelUsed flag.
  if (response.origin === "model" && !response.modelUsed) {
    fail("model-flag-missing", "Model-origin response must set modelUsed.");
  }

  // Model attribution is only valid on a model-origin, model-used response, and its
  // transport provenance must be an explicit, known value — never conflated with origin.
  if (response.modelAttribution) {
    if (response.origin !== "model" || !response.modelUsed) {
      fail("attribution-on-non-model", "Model attribution present on a non-model response.");
    }
    if (
      response.modelAttribution.transport !== "fake" &&
      response.modelAttribution.transport !== "live"
    ) {
      fail("attribution-unknown-transport", "Model attribution has an unknown transport provenance.");
    }
  }

  /*
   * AGENT-PROPOSAL-4A. The attempt flag is orthogonal to origin, so it is NOT constrained by it:
   * a deterministic answer may follow an attempt (withheld), and a model answer always follows
   * one. What IS constrained is the reverse direction — a served model answer that denied having
   * attempted a model would be self-contradictory.
   */
  if (
    response.modelInvocationAttempted !== undefined &&
    typeof response.modelInvocationAttempted !== "boolean"
  ) {
    fail("attempt-flag-malformed", "Model invocation attempted must be a boolean when present.");
  }
  if (response.origin === "model" && response.modelInvocationAttempted === false) {
    fail("attempt-flag-denied", "A model-origin response cannot deny that a model invocation was attempted.");
  }

  if (issues.length > 0) {
    return { valid: false, issues, codes, response: safeFallback(response, issues) };
  }
  return { valid: true, issues: [], codes: [], response };
}
