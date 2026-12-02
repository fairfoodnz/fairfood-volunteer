/**
 * The "What we provide" line under the dress code on a shift page.
 *
 * The site-wide wording lives in /admin/settings (`whatWeProvide` in
 * src/lib/site-copy.ts). A programme can override it via `Program.whatWeProvide`,
 * whose three states are only ever interpreted here:
 *
 *   null  → use the site-wide line (every programme, unless a coordinator chose otherwise)
 *   ""    → show no line (e.g. an off-site programme where we hand nothing out)
 *   text  → show this line instead
 */

export const PROVIDED_MODES = ["default", "custom", "hidden"] as const;
export type ProvidedMode = (typeof PROVIDED_MODES)[number];

export const PROVIDED_MAX_LENGTH = 160;

export function isProvidedMode(value: unknown): value is ProvidedMode {
  return (
    typeof value === "string" &&
    (PROVIDED_MODES as readonly string[]).includes(value)
  );
}

/** Which option the admin form should show as selected for a stored value. */
export function providedModeOf(stored: string | null): ProvidedMode {
  if (stored === null) return "default";
  return stored.trim() ? "custom" : "hidden";
}

/**
 * What to store for a submitted form. A "custom" choice with an empty box
 * would otherwise silently hide the line, so it's reported as an error
 * instead of guessed at.
 */
export function storedProvided(
  mode: ProvidedMode,
  text: string,
): { ok: true; value: string | null } | { ok: false; error: string } {
  switch (mode) {
    case "default":
      return { ok: true, value: null };
    case "hidden":
      return { ok: true, value: "" };
    case "custom": {
      const trimmed = text.trim();
      if (!trimmed) {
        return {
          ok: false,
          error:
            "Write the “What we provide” line, or choose “Don’t show it”.",
        };
      }
      if (trimmed.length > PROVIDED_MAX_LENGTH) {
        return {
          ok: false,
          error: `Keep the “What we provide” line under ${PROVIDED_MAX_LENGTH} characters.`,
        };
      }
      return { ok: true, value: trimmed };
    }
  }
}

/** The line to render for a programme, or null to render none. */
export function resolveProvided(
  stored: string | null,
  siteWide: string,
): string | null {
  if (stored === null) return siteWide.trim() || null;
  return stored.trim() || null;
}
