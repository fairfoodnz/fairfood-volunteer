import { describe, expect, it } from "vitest";
import {
  PROVIDED_MAX_LENGTH,
  isProvidedMode,
  providedModeOf,
  resolveProvided,
  storedProvided,
} from "@/lib/what-we-provide";

const SITE_WIDE = "Hi-vis, aprons, gloves and a cuppa on us.";

describe("resolveProvided", () => {
  it("falls back to the site-wide line when the programme has no override", () => {
    expect(resolveProvided(null, SITE_WIDE)).toBe(SITE_WIDE);
  });

  it("shows nothing when the programme hides the line", () => {
    expect(resolveProvided("", SITE_WIDE)).toBeNull();
    expect(resolveProvided("   ", SITE_WIDE)).toBeNull();
  });

  it("uses the programme's own line when set", () => {
    expect(resolveProvided("Aprons on us.", SITE_WIDE)).toBe("Aprons on us.");
  });
});

describe("providedModeOf", () => {
  it("maps each stored state to its form option", () => {
    expect(providedModeOf(null)).toBe("default");
    expect(providedModeOf("")).toBe("hidden");
    expect(providedModeOf("Aprons on us.")).toBe("custom");
  });
});

describe("storedProvided", () => {
  it("stores null for the site-wide line and empty string for hidden", () => {
    expect(storedProvided("default", "ignored")).toEqual({ ok: true, value: null });
    expect(storedProvided("hidden", "ignored")).toEqual({ ok: true, value: "" });
  });

  it("trims a custom line", () => {
    expect(storedProvided("custom", "  Aprons on us. ")).toEqual({
      ok: true,
      value: "Aprons on us.",
    });
  });

  it("refuses a custom choice with nothing written, rather than hiding the line", () => {
    expect(storedProvided("custom", "   ").ok).toBe(false);
  });

  it("refuses an over-long custom line", () => {
    expect(storedProvided("custom", "x".repeat(PROVIDED_MAX_LENGTH + 1)).ok).toBe(false);
  });

  it("round-trips through providedModeOf", () => {
    for (const mode of ["default", "hidden", "custom"] as const) {
      const r = storedProvided(mode, "Aprons on us.");
      if (!r.ok) throw new Error("expected ok");
      expect(providedModeOf(r.value)).toBe(mode);
    }
  });
});

describe("isProvidedMode", () => {
  it("accepts only the known modes", () => {
    expect(isProvidedMode("default")).toBe(true);
    expect(isProvidedMode("custom")).toBe(true);
    expect(isProvidedMode("hidden")).toBe(true);
    expect(isProvidedMode("nope")).toBe(false);
    expect(isProvidedMode(null)).toBe(false);
  });
});
