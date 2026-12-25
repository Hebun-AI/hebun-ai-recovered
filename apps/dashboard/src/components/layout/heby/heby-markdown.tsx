/*
 * heby-markdown.tsx — HEBY-TRUTH-UX-REPAIR-1: Heby's answer text, read as the Markdown it is.
 *
 * The model writes Markdown (headings, bold, lists). `HebyBubble` used to print it verbatim, so a
 * Director read `## Neden bu öneri?` and `**…**` as literal characters. This renders a SMALL,
 * CLOSED subset of Markdown into React elements and nothing else.
 *
 * ── WHY IT CANNOT INJECT ─────────────────────────────────────────────────────
 *
 * The answer is untrusted model output. This module never produces an HTML string: every piece of
 * text becomes a React text child, which React escapes. There is no `dangerouslySetInnerHTML`, no
 * HTML parser and no raw-HTML pass-through — `<script>` in an answer is shown as those characters.
 * A link is rendered only for an `http:` / `https:` URL or a same-site path starting with a single
 * `/`; any other scheme (`javascript:`, `data:`, `vbscript:` …) stays plain text. External links open
 * with `rel="noopener noreferrer"`.
 *
 * ── WHAT IT RENDERS ─────────────────────────────────────────────────────────
 *
 *   # … ######      heading (h3 / h4 / h5 — the answer sits inside a page that owns h1/h2)
 *   - * +  item     unordered list          1. / 1) item   ordered list
 *   ``` … ```       code block, its language named            ---   rule
 *   | a | b |       table, when a |---|---| line follows the header
 *   **x** __x__     strong                  *x*            emphasis
 *   `x`             inline code             [t](url)       link (rules above)
 *
 * Anything else is a paragraph line. Nothing is dropped: an unrecognised construct is shown as the
 * text it was. Pure and deterministic, so `renderToStaticMarkup` proves it.
 */
import type { ReactNode } from "react";

/* ── Inline ─────────────────────────────────────────────────────────────── */

const SAFE_HREF = /^(https?:\/\/[^\s]+|\/(?![\/\\])[^\s]*)$/i;

export function isSafeHebyHref(href: string): boolean {
  return SAFE_HREF.test(href.trim());
}

/* Earliest-match tokenizer. Order within one position: code, link, strong, emphasis. */
const INLINE = /(`[^`\n]+`)|(\[[^\]\n]+\]\([^)\s]+\))|(\*\*[^*\n]+?\*\*|__[^_\n]+?__)|(\*[^*\s][^*\n]*?\*)/;

export function renderHebyInline(text: string, keyPrefix = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  let n = 0;
  while (rest.length > 0) {
    const m = INLINE.exec(rest);
    if (!m || m.index === undefined) {
      out.push(rest);
      break;
    }
    if (m.index > 0) out.push(rest.slice(0, m.index));
    const token = m[0];
    const key = `${keyPrefix}-${n++}`;
    if (m[1]) {
      out.push(
        <code key={key} className="rounded bg-surface-sunken px-1 py-0.5 font-mono text-[0.85em] text-fg">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (m[2]) {
      const close = token.indexOf("](");
      const label = token.slice(1, close);
      const href = token.slice(close + 2, -1);
      if (isSafeHebyHref(href)) {
        const external = /^https?:/i.test(href);
        out.push(
          <a
            key={key}
            href={href}
            className="text-highlight underline underline-offset-2"
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {renderHebyInline(label, key)}
          </a>,
        );
      } else {
        out.push(token);
      }
    } else if (m[3]) {
      out.push(
        <strong key={key} className="font-semibold text-fg">
          {renderHebyInline(token.slice(2, -2), key)}
        </strong>,
      );
    } else {
      out.push(<em key={key}>{renderHebyInline(token.slice(1, -1), key)}</em>);
    }
    rest = rest.slice(m.index + token.length);
  }
  return out;
}

/* ── Blocks ─────────────────────────────────────────────────────────────── */

type Block =
  | { readonly kind: "heading"; readonly level: number; readonly text: string }
  | { readonly kind: "ul" | "ol"; readonly items: string[] }
  | { readonly kind: "pre"; readonly lines: string[]; readonly language: string }
  | { readonly kind: "table"; readonly head: string[]; readonly rows: string[][]; readonly right: boolean[] }
  | { readonly kind: "rule" }
  | { readonly kind: "p"; readonly lines: string[] };

const HEADING = /^(#{1,6})\s+(\S.*)$/;
const UL_ITEM = /^\s*[-*+]\s+(.*)$/;
const OL_ITEM = /^\s*\d{1,3}[.)]\s+(.*)$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
/* The info string holds no backtick, so a one-line ```x``` is text and cannot swallow the answer. */
const FENCE = /^\s*```\s*([^\s`]*)[^`]*$/;
const FENCE_END = /^\s*`{3,}\s*$/;
const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const NUMERIC_CELL = /^[+\-−]?[₺$€]?\d[\d.,\s]*(%|₺|\$|€|[A-Z]{3})?$/;
/* More columns than anyone reads; without a cap a few KB of pipes would render a million cells. */
const MAX_COLUMNS = 20;

/* One pipe row into cells. `\|` is a literal pipe; the outer pipes are optional. */
function tableCells(line: string): string[] {
  const body = line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "");
  return body.split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll("\\|", "|"));
}

/* A closing run of `#` is dropped only after a space: "C#" keeps its sign. Written without a regex to stay linear. */
function headingText(raw: string): string {
  const text = raw.trimEnd();
  let end = text.length;
  while (text[end - 1] === "#") end -= 1;
  return end > 0 && end < text.length && /\s/.test(text[end - 1]!) ? text.slice(0, end).trimEnd() : text;
}

const startsOtherBlock = (line: string): boolean =>
  FENCE.test(line) || HEADING.test(line) || UL_ITEM.test(line) || OL_ITEM.test(line);

function startsTable(lines: readonly string[], i: number): boolean {
  const rule = lines[i + 1];
  return lines[i]!.includes("|") && !startsOtherBlock(lines[i]!) && rule !== undefined && rule.includes("|") && TABLE_RULE.test(rule)
    && tableCells(lines[i]!).length === tableCells(rule).length;
}

export function parseHebyMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    const fence = FENCE.exec(line);
    if (fence) {
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !FENCE_END.test(lines[i]!)) body.push(lines[i++]!);
      i += 1; /* the closing fence, when present; an unclosed fence runs to the end */
      blocks.push({ kind: "pre", lines: body, language: fence[1]!.slice(0, 20) });
      continue;
    }
    if (line.trim() === "") {
      i += 1;
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push({ kind: "heading", level: heading[1]!.length, text: headingText(heading[2]!) });
      i += 1;
      continue;
    }
    if (RULE.test(line)) {
      blocks.push({ kind: "rule" });
      i += 1;
      continue;
    }
    if (startsTable(lines, i)) {
      const head = tableCells(line);
      const marks = tableCells(lines[i + 1]!);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.includes("|") && !startsOtherBlock(lines[i]!)) rows.push(tableCells(lines[i++]!));
      /* A row longer than the header widens the table; past the cap the rest stays in the last cell as text. */
      const width = Math.min(MAX_COLUMNS, Math.max(head.length, ...rows.map((row) => row.length)));
      const pad = (row: string[]) =>
        row.length > width
          ? [...row.slice(0, width - 1), row.slice(width - 1).join(" | ")]
          : [...row, ...Array<string>(width - row.length).fill("")];
      const body = rows.map(pad);
      /* Right when the author wrote `---:`, or wrote no alignment and every filled cell is a number. */
      const right = pad(head).map((_, c) => {
        const mark = marks[c] ?? "";
        if (mark.startsWith(":") || mark.endsWith(":")) return !mark.startsWith(":");
        const filled = body.map((row) => row[c]!).filter((cell) => cell !== "");
        return filled.length > 0 && filled.every((cell) => NUMERIC_CELL.test(cell));
      });
      blocks.push({ kind: "table", head: pad(head), rows: body, right });
      continue;
    }
    const listKind = UL_ITEM.test(line) ? "ul" : OL_ITEM.test(line) ? "ol" : null;
    if (listKind) {
      const pattern = listKind === "ul" ? UL_ITEM : OL_ITEM;
      const items: string[] = [];
      while (i < lines.length && pattern.test(lines[i]!)) items.push(pattern.exec(lines[i++]!)![1]!);
      blocks.push({ kind: listKind, items });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() !== "" &&
      !startsTable(lines, i) &&
      !HEADING.test(lines[i]!) &&
      !RULE.test(lines[i]!) &&
      !FENCE.test(lines[i]!) &&
      !UL_ITEM.test(lines[i]!) &&
      !OL_ITEM.test(lines[i]!)
    ) {
      para.push(lines[i++]!);
    }
    blocks.push({ kind: "p", lines: para });
  }
  return blocks;
}

const HEADING_CLASS = "mt-3 first:mt-0 font-semibold text-fg";

export function HebyMarkdown({ text }: { text: string }) {
  const blocks = parseHebyMarkdown(text);
  return (
    <div data-heby-markdown="" className="flex flex-col gap-2 break-words text-[0.95rem] leading-7 text-fg-secondary">
      {blocks.map((block, b) => {
        const key = `b${b}`;
        switch (block.kind) {
          case "heading": {
            const content = renderHebyInline(block.text, key);
            if (block.level <= 2) return <h3 key={key} className={`${HEADING_CLASS} text-[1.02rem]`}>{content}</h3>;
            if (block.level === 3) return <h4 key={key} className={`${HEADING_CLASS} text-[0.97rem]`}>{content}</h4>;
            return <h5 key={key} className={`${HEADING_CLASS} text-[0.95rem]`}>{content}</h5>;
          }
          case "ul":
          case "ol": {
            const List = block.kind;
            return (
              <List key={key} className={`flex flex-col gap-1 pl-5 ${block.kind === "ul" ? "list-disc" : "list-decimal"}`}>
                {block.items.map((item, n) => (
                  <li key={`${key}-${n}`}>{renderHebyInline(item, `${key}-${n}`)}</li>
                ))}
              </List>
            );
          }
          case "pre":
            return (
              <figure key={key} className="overflow-hidden rounded-md border border-border bg-surface-sunken">
                {block.language ? (
                  <figcaption className="border-b border-border px-3 py-1.5 font-mono text-[0.75rem] text-fg-muted">{block.language}</figcaption>
                ) : null}
                <pre role="region" aria-label="Code" tabIndex={0} className="focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-highlight overflow-x-auto p-3 font-mono text-[0.82rem] leading-6 text-fg">
                  <code>{block.lines.join("\n")}</code>
                </pre>
              </figure>
            );
          case "table":
            return (
              <div key={key} role="region" aria-label="Table" tabIndex={0} className="focus-visible:outline-2 focus-visible:outline-highlight overflow-x-auto rounded-md border border-border">
                <table className="w-full border-collapse text-[0.88rem] leading-6">
                  <thead className="bg-surface-raised text-fg">
                    <tr>
                      {block.head.map((cell, c) => (
                        <th key={c} scope="col" className={`px-3 py-2 align-bottom text-[0.82rem] font-semibold normal-case tracking-normal text-fg ${block.right[c] ? "text-right" : "text-left"}`}>
                          {renderHebyInline(cell, `${key}-h${c}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, n) => (
                      <tr key={n} className="border-t border-border">
                        {row.map((cell, c) => (
                          <td key={c} className={`px-3 py-2 align-top ${block.right[c] ? "whitespace-nowrap text-right tabular-nums" : "min-w-28 text-left"}`}>
                            {renderHebyInline(cell, `${key}-${n}-${c}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "rule":
            return <hr key={key} className="border-border" />;
          default:
            return (
              <p key={key}>
                {block.lines.flatMap((line, n) => [
                  ...(n > 0 ? [<br key={`${key}-br${n}`} />] : []),
                  ...renderHebyInline(line, `${key}-${n}`),
                ])}
              </p>
            );
        }
      })}
    </div>
  );
}
