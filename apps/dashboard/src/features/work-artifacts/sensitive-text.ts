/*
 * work-artifacts/sensitive-text.ts — HEBY-REPORT-CONTEXT-1.
 *
 * Whether a text holds a credential, an e-mail address, or a phone, card, IBAN or Turkish ID number.
 * It starts from PUBLIC-CONTENT-GUARD-1's rules (`scripts/ci/public-content-guard.mjs`) and is
 * stricter: that guard reads repository files, this one a person's report. Everything the guard
 * catches is caught here; `tests/heby-report-context-1` holds that.
 *
 * It answers yes or no and never names the value. Patterns, not understanding: some formats, names
 * and street addresses pass, and the surface says so. Every pattern must stay fast on 100,000
 * characters (measured in the same test).
 *
 * Pure.
 */
const KEYS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bsk-ant-[\w-]{20,}/, /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\bgithub_pat_\w{40,}/, /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/, /\bAIza[\w-]{35}/,
  /\bGOCSPX-[\w-]{20,}/, /\bya29\.[\w-]{30,}/, /\bxox[abprs]-[\w-]{20,}/, /\b[sr]k_(?:live|test)_[A-Za-z0-9]{16,}/,
  /\bwhsec_[A-Za-z0-9]{24,}/, /\bsbp_[A-Za-z0-9]{20,}/, /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/,
  /\b(?:EAA|IGAA)[A-Za-z0-9]{60,}/, /\beyJ[\w-]{15,1000}\.eyJ[\w-]{15}/,
  /\bBearer\s{1,3}(?=\S{0,64}\d)[\w.~+/=-]{16}/i,
];
const DB_PASSWORD = /\b(?:postgres(?:ql)?|mysql|rediss?|mongodb(?:\+srv)?):\/\/[^:\s/"'`$<{]{0,64}:[^@\s"'`$<{]{1,200}@/;
/**
 * Any international number that is not a grouped amount, Turkish mobiles and landlines, and a number
 * without its zero only beside a word that says it is a phone: tables are full of such figures.
 */
const PHONE = [
  /(?:(?<![\w.])\+|(?<![\w.,:])00)(?!\d{1,3}(?:[.,]\d{3})+(?![.,]?\d))[ (]*[1-9](?:[ ./()-]{0,3}\d){8,13}(?!\d)/,
  /(?<![\w.])(?:\+?90[ ./-]?|0[ ./-]?)\(?[2-58]\d{2}\)?[ ./-]?\d{3}[ ./-]?\d{2}[ ./-]?\d{2}(?!\w)/,
  /(?:tel|phone|gsm|cep|mobile|whatsapp|fax)[^\d\n]{0,15}[2-5]\d{2}\)?[ ./-]?\d{3}[ ./-]?\d{2}[ ./-]?\d{2}(?!\w)/i,
];
/** The guard's own Turkish shape, whatever its check digits say; any other country's must check out. */
const TURKISH_IBAN = /\bTR\d{2}(?: ?\d{4}){5} ?\d{2}\b/;
const IBAN = /(?<![a-z\d])[a-z]{2}\d{2}(?:[ .-]?[a-z\d]){11,30}/gi;
/** A named secret with a value that has a digit, also in Markdown bold or a table cell: "**Password:** hunter22". */
const NAMED_SECRET = /(?:password|passwd|parola|[şs][iıİ]fre|api[ _-]?key|secret[ _-](?:access[ _-])?key|client[ _-]secret|(?:access|auth|refresh)[ _-]?token)["'*_`]{0,3}\s{0,3}[:=|]["'*_`\s]{0,6}(?!https?:|\d{1,3}(?:[.,]\d{3})+(?![\w.,]))(?=[^\s|]{0,64}\d)[^\s|]{6}/i;
const CARD = /(?<!\d)(?:[3-6]\d{3}[ .-]?\d{4}[ .-]?\d{4}[ .-]?\d{3,4}|3[47]\d{2}[ .-]?\d{6}[ .-]?\d{5})(?!\d)/g;
const TURKISH_ID = /(?<!\d)[1-9]\d{2} ?\d{3} ?\d{3} ?\d{2}(?!\d)/g;
const AT = /\s?[[({]\s?at\s?[\])}]\s?/gi;
const DOT = /\s?[[({]\s?dot\s?[\])}]\s?/gi;
const MAIL_USER = /[\p{L}\p{N}._%+-]$/u;
const MAIL_HOST = /^(?:[\p{L}\p{N}-]{1,63}\.){1,8}\p{L}{2,24}/u;
/** Characters that show nothing and would split a value in two. */
const INVISIBLE = /[\u00ad\u200b-\u200f\u2060-\u2064\ufeff]/g;

function hasAddress(text: string): boolean {
  for (let at = text.indexOf("@"); at >= 0; at = text.indexOf("@", at + 1)) {
    if (MAIL_USER.test(text.slice(Math.max(0, at - 2), at)) && MAIL_HOST.test(text.slice(at + 1, at + 260))) return true;
  }
  return false;
}

const digitsOf = (value: string) => [...value].filter((c) => c >= "0" && c <= "9").map(Number);

function isCard(value: string): boolean {
  const sum = digitsOf(value)
    .reverse()
    .reduce((total, digit, i) => total + (i % 2 === 0 ? digit : digit > 4 ? digit * 2 - 9 : digit * 2), 0);
  return sum % 10 === 0;
}

function isTurkishId(value: string): boolean {
  const d = digitsOf(value);
  const odd = d[0]! + d[2]! + d[4]! + d[6]! + d[8]!;
  const even = d[1]! + d[3]! + d[5]! + d[7]!;
  return (((odd * 7 - even) % 10) + 10) % 10 === d[9] && (odd + even + d[9]!) % 10 === d[10];
}

/** The words after an IBAN can be read into it, so every point where a group ends is tried. */
function isIban(candidate: string): boolean {
  const groups = candidate.toUpperCase().split(/[ .-]/);
  let value = "";
  for (const group of groups) {
    value += group;
    if (value.length < 15 || value.length > 34) continue;
    const digits = [...(value.slice(4) + value.slice(0, 4))].map((c) => parseInt(c, 36)).join("");
    if ([...digits].reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0) === 1) return true;
  }
  return false;
}

const plainOf = (text: string) => text.normalize("NFKC").replace(INVISIBLE, "").replace(/[\u2010-\u2015\u2212]/g, "-");

export function holdsSensitiveText(text: string): boolean {
  return hasAddress(plainOf(text).replace(AT, "@").replace(DOT, ".")) || holdsSecretOrNumber(text);
}

/** The same without the e-mail rule, for text whose addresses are removed before it leaves. */
export function holdsSecretOrNumber(text: string): boolean {
  const plain = plainOf(text);
  return (
    [...KEYS, DB_PASSWORD, ...PHONE, TURKISH_IBAN, NAMED_SECRET].some((rule) => rule.test(plain)) ||
    (plain.match(IBAN) ?? []).some(isIban) ||
    (plain.match(CARD) ?? []).some(isCard) ||
    (plain.match(TURKISH_ID) ?? []).some(isTurkishId)
  );
}
