/*
 * auth-runtime/identity-address-match.ts — P0, the comparison and nothing else.
 *
 * PURE. No I/O, no clock, no logging. It recognises only the addresses it is HANDED: there is no
 * "looks like an email" pattern here. A match is reported as a COUNT; no address ever leaves.
 *
 * ── CANONICAL TEXT ───────────────────────────────────────────────────────────
 *
 * One round: drop default-ignorable and format characters (zero-width, joiners, soft hyphen, BOM,
 * bidi controls, Hangul fillers, variation selectors); decode `\u0040`; decode percent runs as UTF-8
 * (a malformed byte becomes U+FFFD in place, valid neighbours survive); NFKD (compatibility forms:
 * fullwidth `＠`/`％４０`, small `﹫`); drop combining marks; lower case; Turkish `ı` → `i`. The round
 * repeats until the text stops changing, so an escape rebuilt by removing an invisible (`%4<ZWSP>0`),
 * a mark (`%6\u03011`) or by decoding (`%5Cu0040`) is decoded too. It is bounded: text still changing
 * after MAX_ROUNDS is UNRESOLVED, and an unresolved text is refused by the caller, never guessed.
 *
 * ── MATCHING: THE WHOLE ADDRESS, ON ADDRESS BOUNDARIES ───────────────────────
 *
 * A member address matches when its canonical form occurs in the canonical text, not preceded by a
 * character that would extend its local part and not followed by one that would extend its domain.
 * Any local-part character is supported (apostrophes, Unicode, supplementary planes) because the
 * comparison is of the whole address, never of a scanned run.
 *
 * ── OUT OF SCOPE (deliberately; recorded in the P0 report) ───────────────────
 *
 *   - `@` look-alikes no Unicode normalisation maps (e.g. U+13AF `Ꭿ`), and spelled separators
 *     (`(at)`, ` at `);
 *   - obfuscated domains (`acme-rugs dot test`), base64 or other encodings, an address split across
 *     fields or reordered;
 *   - sub-addressing (`name+tag@…`) and other spellings that are a DIFFERENT string from the stored
 *     address;
 *   - addresses of people who are not members of the organization;
 *   - provider-side native web search results, which never pass through Hebun's request.
 * The source layer — no Heby grounding source reads `users.email` — is the first defence; this is
 * the second, and it guarantees only what is listed above it.
 */

/** How many canonicalisation rounds before a still-changing text is treated as unresolved. */
export const MAX_ROUNDS = 4;

const IGNORABLE = /[\p{Default_Ignorable_Code_Point}\p{Cf}]/gu;
const UTF8 = new TextDecoder("utf-8", { fatal: false });

function percentDecode(text: string): string {
  return text.replace(/(?:%[0-9a-f]{2})+/gi, (run) =>
    UTF8.decode(Uint8Array.from(run.match(/%[0-9a-f]{2}/gi)!.map((h) => parseInt(h.slice(1), 16)))),
  );
}

function round(text: string): string {
  return percentDecode(text.replace(IGNORABLE, "").replace(/\\u0040/gi, "@"))
    .normalize("NFKD")
    .replace(IGNORABLE, "")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ı/g, "i");
}

/** Canonical form of `text`, and whether it reached a fixed point within MAX_ROUNDS. */
export function canonicalize(text: string): { readonly text: string; readonly resolved: boolean } {
  let current = text;
  for (let n = 0; n < MAX_ROUNDS; n += 1) {
    const next = round(current);
    if (next === current) return { text: current, resolved: true };
    current = next;
  }
  return { text: current, resolved: round(current) === current };
}

/**
 * The text of a value exactly as a provider reads it: every string leaf, joined by newlines. Never
 * JSON: serialisation would escape the very characters canonicalisation decodes.
 */
export function textOf(value: unknown): string {
  const parts: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === "string") parts.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(value);
  return parts.join("\n");
}

/** A code point that, written just before an address, would make it a longer local part. */
const EXTENDS_LOCAL = /[\p{L}\p{N}.%+'-]$/u;
/** Formatting that may sit directly before an address (Markdown emphasis, code). */
const MARKUP_RUN = /[_*~`]*$/;

/**
 * Does the text before `start` make the address a LONGER local part? Letters, digits and `.%+'-` do.
 * A run of formatting characters does only when it contains `_` and is itself glued to such a
 * character (`buyer_ali…` is another mailbox; `_ali…_` after a space is emphasis). `/` and `=` are
 * deliberately NOT extensions, so URL paths and query strings stay protected.
 */
function extendsLocal(hay: string, start: number): boolean {
  const before = hay.slice(Math.max(0, start - 16), start);
  const run = MARKUP_RUN.exec(before)![0];
  const lead = before.slice(0, before.length - run.length);
  return run.length === 0 ? EXTENDS_LOCAL.test(lead) : run.includes("_") && EXTENDS_LOCAL.test(lead);
}
/** A code point that, written just after an address, would make it a longer domain. */
const EXTENDS_DOMAIN = /^(?:[\p{L}\p{N}-]|\.[\p{L}\p{N}])/u;

/**
 * How many DISTINCT handed addresses occur in `text`, or `unresolved` when the text, or ANY handed
 * address, has no usable canonical form. A stored address is compared exactly as canonicalised (never
 * trimmed); one that does not resolve to a non-empty local part and domain is not skipped, it makes
 * the whole check refuse. Never returns, logs or throws an address.
 *
 * Grouped by domain: each `@domain` occurrence is found once, and the local part before it is looked
 * up by length in that domain's set — cost is occurrences × distinct local lengths, not × members.
 */
export function countAddressesIn(text: string, addresses: Iterable<string>): number | "unresolved" {
  const canonical = canonicalize(text);
  if (!canonical.resolved) return "unresolved";
  const hay = canonical.text;
  if (!hay.includes("@")) return 0;

  const byDomain = new Map<string, { readonly locals: Set<string>; readonly lengths: Set<number> }>();
  for (const address of addresses) {
    const stored = canonicalize(address);
    const folded = stored.text;
    const at = folded.lastIndexOf("@");
    if (!stored.resolved || at <= 0 || at === folded.length - 1) return "unresolved";
    const domain = folded.slice(at);
    const entry = byDomain.get(domain) ?? { locals: new Set<string>(), lengths: new Set<number>() };
    entry.locals.add(folded.slice(0, at));
    entry.lengths.add(at);
    byDomain.set(domain, entry);
  }

  const found = new Set<string>();
  for (const [domain, { locals, lengths }] of byDomain) {
    for (let at = hay.indexOf(domain); at !== -1; at = hay.indexOf(domain, at + 1)) {
      if (EXTENDS_DOMAIN.test(hay.slice(at + domain.length, at + domain.length + 3))) continue;
      for (const length of lengths) {
        if (length > at) continue;
        const local = hay.slice(at - length, at);
        if (locals.has(local) && !extendsLocal(hay, at - length)) {
          found.add(local + domain);
        }
      }
    }
  }
  return found.size;
}
