import { Fragment } from "react";
import { appOrigin } from "@/lib/auth";
import { linkify } from "@/lib/linkify";
import { cn } from "@/lib/utils";

/**
 * Renders coordinator-written plain text with its URLs and email addresses
 * turned into links. Line breaks are left to the caller's `whitespace-pre-line`
 * so this stays an inline run that can sit inside any text element.
 */
export function LinkifiedText({
  text,
  linkClassName,
}: {
  text: string;
  linkClassName?: string;
}) {
  const tokens = linkify(text, appOrigin());
  return (
    <>
      {tokens.map((token, i) =>
        token.type === "text" ? (
          <Fragment key={i}>{token.value}</Fragment>
        ) : (
          <a
            key={i}
            href={token.href}
            // Off-site links open in a new tab so a volunteer partway through
            // picking a shift doesn't lose their place.
            {...(token.external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            className={cn(
              // Long URLs have no natural break points; let them wrap anywhere
              // rather than push the page wider than a phone screen.
              "font-medium text-leaf-deep underline underline-offset-4 [overflow-wrap:anywhere] hover:text-leaf-ink",
              linkClassName,
            )}
          >
            {token.value}
            {token.external && (
              <span className="sr-only"> (opens in a new tab)</span>
            )}
          </a>
        ),
      )}
    </>
  );
}
