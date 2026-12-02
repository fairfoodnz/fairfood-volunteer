import { describe, expect, it } from "vitest";
import { linkify } from "@/lib/linkify";

const SITE = "https://volunteer.fairfood.org.nz";

const links = (text: string) =>
  linkify(text, SITE)
    .filter((t) => t.type === "link")
    .map((t) => t.value);

describe("linkify", () => {
  it("returns plain text untouched as a single token", () => {
    expect(linkify("Bring a water bottle.", SITE)).toEqual([
      { type: "text", value: "Bring a water bottle." },
    ]);
  });

  it("returns nothing for an empty string", () => {
    expect(linkify("", SITE)).toEqual([]);
  });

  it("links a URL and keeps the surrounding text", () => {
    expect(
      linkify("Find out more: https://www.fairfood.org.nz/sunday-blessings", SITE),
    ).toEqual([
      { type: "text", value: "Find out more: " },
      {
        type: "link",
        value: "https://www.fairfood.org.nz/sunday-blessings",
        href: "https://www.fairfood.org.nz/sunday-blessings",
        external: true,
      },
    ]);
  });

  it("reproduces the input exactly when tokens are joined", () => {
    const text =
      "Cleaning up \n\nFind out more: https://fairfood.org.nz/a?b=1&c=2#d.\nOr (www.example.org).";
    expect(
      linkify(text, SITE)
        .map((t) => t.value)
        .join(""),
    ).toBe(text);
  });

  it("leaves sentence punctuation after a URL out of the link", () => {
    expect(links("See https://fairfood.org.nz.")).toEqual(["https://fairfood.org.nz"]);
    expect(links("See https://fairfood.org.nz, then book.")).toEqual([
      "https://fairfood.org.nz",
    ]);
    expect(links("“https://fairfood.org.nz/about”")).toEqual([
      "https://fairfood.org.nz/about",
    ]);
  });

  it("drops a closing bracket the URL didn't open, but keeps a balanced one", () => {
    expect(links("(see https://fairfood.org.nz/about)")).toEqual([
      "https://fairfood.org.nz/about",
    ]);
    expect(links("https://en.wikipedia.org/wiki/Kai_(food)")).toEqual([
      "https://en.wikipedia.org/wiki/Kai_(food)",
    ]);
  });

  it("adds https to a bare www. address", () => {
    const [, link] = linkify("Visit www.fairfood.org.nz today", SITE);
    expect(link).toMatchObject({
      type: "link",
      value: "www.fairfood.org.nz",
      href: "https://www.fairfood.org.nz/",
    });
  });

  it("turns an email address into a mailto link", () => {
    const [, link] = linkify("Email volunteering@fairfood.org.nz.", SITE);
    expect(link).toEqual({
      type: "link",
      value: "volunteering@fairfood.org.nz",
      href: "mailto:volunteering@fairfood.org.nz",
      external: false,
    });
  });

  it("keeps an @ inside a URL as part of that URL", () => {
    expect(links("https://example.org/share?to=a@b.org")).toEqual([
      "https://example.org/share?to=a@b.org",
    ]);
  });

  it("marks links on the portal's own origin as internal", () => {
    const [, link] = linkify(`Book at ${SITE}/shifts`, SITE);
    expect(link).toMatchObject({ type: "link", external: false });
  });

  it("treats every web link as external when no site origin is given", () => {
    const [, link] = linkify(`Book at ${SITE}/shifts`);
    expect(link).toMatchObject({ type: "link", external: true });
  });

  it("never links a non-web scheme", () => {
    expect(links("javascript:alert(1) and ftp://example.org")).toEqual([]);
  });

  it("ignores a bare scheme or a dotless host", () => {
    expect(links("https:// and http://localhost")).toEqual([]);
  });

  it("links several URLs in one block", () => {
    expect(
      links("Menu: https://a.example.org\nMap: https://b.example.org/map"),
    ).toEqual(["https://a.example.org", "https://b.example.org/map"]);
  });
});
