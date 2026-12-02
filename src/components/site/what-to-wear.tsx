import { paragraphs } from "@/lib/site-copy";

/**
 * The dress code plus what we hand out on the day, worded by the coordinators
 * in /admin/settings. Shared by the shift page and the home page FAQ so the
 * two can never drift apart. The booking emails carry the dress code only.
 *
 * `provided` is null when a programme has chosen not to show that line (see
 * src/lib/what-we-provide.ts).
 */
export function WhatToWear({
  dressCode,
  provided,
}: {
  dressCode: string;
  provided: string | null;
}) {
  const lines = paragraphs(dressCode);
  if (provided) lines.push(provided);
  return (
    <div className="space-y-2">
      {lines.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}
