import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { SiteNav } from "@/components/site/nav";
import { SiteFooter } from "@/components/site/footer";
import { ProgramArt } from "@/components/site/illustrations";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/patterns/status-pill";
import { LinkifiedText } from "@/components/patterns/linkified-text";
import {
  formatShiftRange,
  INCLUSIVE_SLUG,
  INCLUSIVE_MAILTO,
  isLinkVisible,
  isListedPublicly,
  NOINDEX,
} from "@/lib/programs";
import { currentUser } from "@/lib/auth";
import {
  sumBlocks,
  shiftAvailability,
  summarizeBlocks,
  blockKindLabel,
} from "@/lib/shifts";
import { countOf } from "@/lib/format";
import { BookingStatus, Role } from "@/generated/prisma";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

// Shared, request-deduplicated fetch shared by generateMetadata and the page.
// Visibility is enforced after the fetch (not in the WHERE) so admins can open
// a private programme to preview it; both callers apply the same rule, so a
// hidden programme never leaks metadata for a page that returns notFound.
// The list shows the next 12; `_count` carries the true upcoming total for the
// "See N open shifts" button so it isn't capped by the `take`.
const getProgram = cache((slug: string) => {
  const upcoming = { startsAt: { gte: new Date() }, cancelled: false };
  return db.program.findFirst({
    where: { slug },
    include: {
      _count: { select: { shifts: { where: upcoming } } },
      shifts: {
        where: upcoming,
        orderBy: { startsAt: "asc" },
        take: 12,
        include: {
          _count: {
            select: { bookings: { where: { status: BookingStatus.CONFIRMED } } },
          },
          blocks: { select: { slots: true, kind: true } },
        },
      },
    },
  });
});

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const program = await getProgram(slug);
  // Private/archived programmes reveal nothing in the <head>, even on the
  // admin preview — no title, no description, and never indexable.
  if (!program || !isLinkVisible(program.visibility)) return { robots: NOINDEX };
  const title = `${program.title} · Fair Food Volunteer`;
  const description = (program.tagline || program.description || "")
    .replace(/\s+/g, " ")
    .slice(0, 160);
  const canonical = `/programs/${program.slug}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical },
    // An unlisted programme that Google indexes is not unlisted.
    ...(isListedPublicly(program.visibility) ? {} : { robots: NOINDEX }),
  };
}

export default async function ProgramPage({ params }: Props) {
  const { slug } = await params;

  const program = await getProgram(slug);
  if (!program) notFound();

  // PRIVATE and ARCHIVED programmes have no public page. Coordinators can still
  // open one to check their copy before sharing it, so the 404 is scoped to
  // everyone else rather than baked into the query.
  if (!isLinkVisible(program.visibility)) {
    const viewer = await currentUser();
    if (viewer?.role !== Role.ADMIN) notFound();
  }

  // Inclusive volunteering runs by arrangement with pre-registered groups: the
  // page stays so people can see we offer it, but it routes to email rather
  // than the self-serve booking flow.
  const isInclusive = program.slug === INCLUSIVE_SLUG;

  // Coordinators can leave these blank — email falls back to the org inbox;
  // phone has no safe default, so the "or call" clause just drops out.
  const contactEmail = program.contactEmail || "volunteering@fairfood.org.nz";
  const contactPhone = program.contactPhone?.trim() || null;
  const upcomingCount = program._count.shifts;
  const gettingHere =
    program.gettingHere ||
    "Free street parking. We’re a five-minute walk from Avondale train station.";

  return (
    <>
      <SiteNav />
      <main id="main" className="flex-1">
        <section className="border-b border-border/60 bg-cream-deep">
          <div className="container-x grid gap-10 py-12 md:grid-cols-[1.4fr_1fr] md:items-center md:py-16">
            <div className="space-y-5">
              <p className="eyebrow text-leaf-deep">{program.tagline}</p>
              <h1 className="display text-balance text-4xl font-bold leading-tight md:text-5xl">
                {program.title}
              </h1>
              {/* pre-line keeps the coordinator's paragraphs and lists. */}
              <p className="max-w-xl whitespace-pre-line text-lg text-foreground/80">
                <LinkifiedText text={program.description.trim()} />
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                {isInclusive ? (
                  <Button asChild size="lg" className="bg-leaf-deep hover:bg-leaf-ink">
                    <Link href={INCLUSIVE_MAILTO}>
                      Enquire about inclusive volunteering →
                    </Link>
                  </Button>
                ) : upcomingCount > 0 ? (
                  <Button asChild size="lg" className="bg-leaf-deep hover:bg-leaf-ink">
                    <Link href={`/shifts?programme=${program.slug}`}>
                      See {countOf(upcomingCount, "upcoming shift")} →
                    </Link>
                  </Button>
                ) : (
                  <Button asChild size="lg" className="bg-leaf-deep hover:bg-leaf-ink">
                    <Link href={`mailto:${contactEmail}?subject=Volunteering`}>
                      Email us to plan a day
                    </Link>
                  </Button>
                )}
                <Button asChild size="lg" variant="outline">
                  <Link href="/programs">All programmes</Link>
                </Button>
              </div>
            </div>
            <div className="relative h-72 overflow-hidden rounded-md bg-cream md:h-96">
              <ProgramArt program={program} />
            </div>
          </div>
        </section>

        <section className="container-x py-12 md:py-16">
          <div className="grid gap-10 md:grid-cols-[1.2fr_1fr]">
            {isInclusive ? (
              <div className="rounded-md border border-border bg-card p-7 md:p-9">
                <h2 className="display text-2xl font-bold md:text-3xl">
                  How to join
                </h2>
                <p className="mt-3 max-w-prose text-foreground/75">
                  Inclusive volunteering runs by arrangement with
                  pre-registered groups, so we can tailor the tasks, support
                  and pace to your crew. Tell us a little about your group and
                  we&rsquo;ll plan a session together — there&rsquo;s nearly
                  always a way.
                </p>
                <Button
                  asChild
                  size="lg"
                  className="mt-6 bg-leaf-deep hover:bg-leaf-ink"
                >
                  <Link href={INCLUSIVE_MAILTO}>
                    Email volunteering@fairfood.org.nz →
                  </Link>
                </Button>
              </div>
            ) : (
            <div>
              <h2 className="display text-2xl font-bold md:text-3xl">
                Next available shifts
              </h2>
              <ul className="mt-6 divide-y divide-border rounded-md border border-border bg-card">
                {program.shifts.length === 0 && (
                  <li className="p-6 text-center text-sm text-foreground/65">
                    No upcoming shifts listed. Email{" "}
                    <a
                      href={`mailto:${contactEmail}`}
                      className="font-semibold text-leaf-deep underline-offset-4 hover:underline"
                    >
                      {contactEmail}
                    </a>{" "}
                    and we&rsquo;ll find a fit.
                  </li>
                )}
                {program.shifts.map((s) => {
                  const { free, isFull } = shiftAvailability(
                    s.capacity,
                    s._count.bookings,
                    sumBlocks(s.blocks),
                  );
                  const groupBlocks = summarizeBlocks(s.blocks);
                  return (
                    <li key={s.id}>
                      <Link
                        href={`/shifts/${s.id}`}
                        className="flex items-center justify-between gap-4 p-5 transition-colors hover:bg-cream-deep/40"
                      >
                        <div className="min-w-0">
                          <p className="font-medium">
                            {formatShiftRange(s.startsAt, s.endsAt)}
                          </p>
                          <p className="text-xs text-foreground/65">
                            {free} of {s.capacity} spots open
                            {groupBlocks.map((b) => (
                              <span
                                key={b.kind}
                                className="ml-2 inline-flex items-center rounded-full border border-clay/30 bg-clay/10 px-2 py-0.5 text-[10px] font-semibold text-clay"
                              >
                                {blockKindLabel(b.kind)} of {b.slots} joining
                              </span>
                            ))}
                          </p>
                        </div>
                        {isFull ? (
                          <span className="flex shrink-0 items-center gap-3">
                            <StatusPill tone="neutral">Full</StatusPill>
                            <span className="font-semibold text-foreground/70">
                              View →
                            </span>
                          </span>
                        ) : (
                          <span className="shrink-0 font-semibold text-leaf-deep">
                            Book →
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
            )}
            {/* Grid items stretch to the row by default, which turned this
                into a mostly-empty panel as tall as the twelve-shift list.
                Size it to its content and pin it under the nav so the
                location and contact details stay in view while scrolling. */}
            <aside className="space-y-3 rounded-md bg-cream-deep p-6 text-sm md:sticky md:top-[calc(var(--impersonation-offset,0px)+6rem)] md:self-start md:p-8">
              <p className="font-mono text-[10px] uppercase tracking-widest text-foreground/65">
                Where you&rsquo;ll be
              </p>
              <p className="font-semibold">{program.location}</p>
              <p className="whitespace-pre-line text-foreground/75">
                {gettingHere}
              </p>
              <hr className="my-4 border-foreground/10" />
              <p className="font-mono text-[10px] uppercase tracking-widest text-foreground/65">
                Pātai?
              </p>
              <p>
                Email{" "}
                <a
                  href={`mailto:${contactEmail}`}
                  className="font-semibold text-leaf-deep underline underline-offset-4 hover:text-leaf-ink"
                >
                  {contactEmail}
                </a>
                {contactPhone ? (
                  <>
                    {" "}
                    or call{" "}
                    <a
                      href={`tel:${contactPhone.replace(/[^\d+]/g, "")}`}
                      className="font-semibold text-leaf-deep underline underline-offset-4 hover:text-leaf-ink"
                    >
                      {contactPhone}
                    </a>
                  </>
                ) : null}
                .
              </p>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
