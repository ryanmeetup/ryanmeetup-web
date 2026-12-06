import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const { editorBackHref } = await import("@/lib/server/editor-page-loader");

describe("editorBackHref", () => {
  it("keeps a local page with its query", () => {
    expect(editorBackHref("/calendar?month=2030-06", "/calendar")).toBe(
      "/calendar?month=2030-06",
    );
  });

  it.each([
    undefined,
    ["/calendar"],
    "https://example.com",
    "//example.com",
    "/\\example.com",
    "/\t/example.com",
    "/\n/example.com",
  ])("falls back for a link that leaves the app: %j", (from) => {
    expect(editorBackHref(from, "/calendar")).toBe("/calendar");
  });
});
