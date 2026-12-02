// Splits coordinator-written plain text (programme descriptions and the like)
// into text and link tokens so a pasted URL or email address renders as a real
// link. The text itself is never treated as HTML: callers render each token as
// a React child, so there is no markup to escape or sanitise.

export type TextToken =
  | { type: "text"; value: string }
  | { type: "link"; value: string; href: string; external: boolean };

// A URL runs until whitespace or a character that can't sit unescaped in one.
// Emails are matched separately so "volunteering@fairfood.org.nz" becomes a
// mailto: link. The URL branch comes first so an "@" inside a URL's query
// string stays part of that URL.
const LINK_PATTERN =
  /\b(?:https?:\/\/|www\.)[^\s<>"]+|\b[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi;

// Sentence punctuation that commonly follows a URL in prose ("see
// https://example.org.") and is almost never the URL's own last character.
const TRAILING_PUNCTUATION = /[.,;:!?'"’”]+$/;

/** Peel trailing prose punctuation, and a closing bracket the URL never opened. */
function trimTrailing(candidate: string): string {
  let url = candidate;
  for (;;) {
    const before = url;
    url = url.replace(TRAILING_PUNCTUATION, "");
    for (const [open, close] of [
      ["(", ")"],
      ["[", "]"],
    ] as const) {
      if (url.endsWith(close) && count(url, open) < count(url, close)) {
        url = url.slice(0, -1);
      }
    }
    if (url === before) return url;
  }
}

function count(s: string, ch: string): number {
  return s.split(ch).length - 1;
}

/**
 * Resolve a matched string to a safe href, or null if it isn't one. Only
 * http(s) and mailto ever come out, so a description can't smuggle in a
 * `javascript:` link.
 */
function toHref(match: string): string | null {
  if (!/^(?:https?:\/\/|www\.)/i.test(match)) {
    return match.includes("@") ? `mailto:${match}` : null;
  }
  const withScheme = /^www\./i.test(match) ? `https://${match}` : match;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    // A bare scheme ("https://") or a dotless host isn't a link anyone meant.
    if (!url.hostname.includes(".")) return null;
    return url.href;
  } catch {
    return null;
  }
}

function isExternal(href: string, siteOrigin: string | undefined): boolean {
  if (href.startsWith("mailto:")) return false;
  if (!siteOrigin) return true;
  try {
    return new URL(href).origin !== new URL(siteOrigin).origin;
  } catch {
    return true;
  }
}

/**
 * Tokenise `text` into alternating text and link runs. Adjacent text is
 * merged, and joining every token's `value` reproduces the input exactly.
 *
 * @param siteOrigin links on this origin are marked `external: false` so they
 *   can open in the same tab.
 */
export function linkify(text: string, siteOrigin?: string): TextToken[] {
  const tokens: TextToken[] = [];
  const pushText = (value: string) => {
    if (!value) return;
    const last = tokens.at(-1);
    if (last?.type === "text") last.value += value;
    else tokens.push({ type: "text", value });
  };

  let cursor = 0;
  for (const m of text.matchAll(LINK_PATTERN)) {
    const start = m.index;
    const value = trimTrailing(m[0]);
    const href = value ? toHref(value) : null;
    if (!href) continue;
    pushText(text.slice(cursor, start));
    tokens.push({
      type: "link",
      value,
      href,
      external: isExternal(href, siteOrigin),
    });
    cursor = start + value.length;
  }
  pushText(text.slice(cursor));
  return tokens;
}
