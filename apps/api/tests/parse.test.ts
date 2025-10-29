import { describe, expect, it } from "vitest";
import { extractTags, extractLinks, isTagOnlyMessage, normalizeWhatsAppNumber } from "../src/lib/parse";

describe("extractTags", () => {
  it("finds unique tags", () => {
    const tags = extractTags("Review #math #science #math");
    expect(tags).toEqual(["#math", "#science"]);
  });
});

describe("extractLinks", () => {
  it("extracts http and https links", () => {
    const text = "Check https://example.com and http://example.org";
    const links = extractLinks(text);
    expect(links).toContain("https://example.com");
    expect(links).toContain("http://example.org");
  });
});

describe("isTagOnlyMessage", () => {
  it("returns true when only tags present", () => {
    expect(isTagOnlyMessage("#exam")).toBe(true);
    expect(isTagOnlyMessage("#exam #math")).toBe(true);
  });

  it("returns false when other text present", () => {
    expect(isTagOnlyMessage("Reminder #exam")).toBe(false);
  });
});

describe("normalizeWhatsAppNumber", () => {
  it("strips whatsapp prefix", () => {
    expect(normalizeWhatsAppNumber("whatsapp:+123")).toBe("+123");
    expect(normalizeWhatsAppNumber("+456")).toBe("+456");
  });
});
