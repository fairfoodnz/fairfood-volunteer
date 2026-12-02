import { expect, test } from "@playwright/test";

test.describe("admin (signed in as a coordinator)", () => {
  test("dashboard shows the roster overview", async ({ page }) => {
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", {
        name: /Today.s rosters & coming weeks/i,
      }),
    ).toBeVisible();
    await expect(page.getByText("Volunteers").first()).toBeVisible();
    // The header CTA is "+ New shift"; the sidebar also has a plain
    // "New shift" link, so match the header one exactly.
    await expect(
      page.getByRole("link", { name: "+ New shift" }),
    ).toBeVisible();
  });

  test("shifts management page loads", async ({ page }) => {
    await page.goto("/admin/shifts");
    await expect(page).toHaveURL(/\/admin\/shifts$/);
    // The admin sidebar (chrome that only renders past the ADMIN guard) is present.
    await expect(
      page.getByRole("link", { name: /New shift/i }).first(),
    ).toBeVisible();
  });

  test("can open the new-shift form", async ({ page }) => {
    await page.goto("/admin/shifts/new");
    await expect(page).toHaveURL(/\/admin\/shifts\/new$/);
    await expect(
      page.getByRole("heading", { name: /Add a shift to the roster/i }),
    ).toBeVisible();
    // Stable form anchors (a generic `form` locator also matches the sidebar
    // sign-out form).
    await expect(page.getByLabel("Programme")).toBeVisible();
    await expect(page.getByLabel("Capacity")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Create shift" }),
    ).toBeVisible();
  });

  test("a programme can hide the site-wide “What we provide” line", async ({
    page,
  }) => {
    // Fixture: "Conscious Kitchen" is seeded PUBLIC with upcoming shifts and
    // no override, so its shift pages carry the site-wide line. No other spec
    // asserts on that line, so flipping it here can't race another test.
    const siteWide = "Hi-vis, aprons, gloves and a cuppa on us.";

    await page.goto("/programs/conscious-kitchen");
    const shiftHref = await page
      .locator('a[href^="/shifts/"]')
      .first()
      .getAttribute("href");
    expect(shiftHref).toBeTruthy();

    await page.goto("/admin/programmes");
    await page
      .getByRole("row", { name: /Conscious Kitchen/ })
      .getByRole("link", { name: /^Edit/ })
      .click();
    await page.waitForURL(/\/admin\/programmes\/(?!new$)[^/]+$/);
    const editUrl = page.url();

    async function choose(option: RegExp) {
      await page.goto(editUrl);
      await page.getByRole("radio", { name: option }).check();
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(page.getByText("Programme saved.")).toBeVisible();
    }

    try {
      await choose(/Don.t show it/);
      await page.goto(shiftHref!);
      await expect(page.getByText(/Fully enclosed shoes/)).toBeVisible();
      await expect(page.getByText(siteWide)).toHaveCount(0);
    } finally {
      await choose(/Same as every programme/);
    }

    await page.goto(shiftHref!);
    await expect(page.getByText(siteWide)).toBeVisible();
  });
});
