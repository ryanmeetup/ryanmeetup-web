import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { files } = vi.hoisted(() => ({ files: new Map<string, string>() }));

vi.mock("node:fs", () => ({
  readdirSync: () => [...files.keys()],
  readFileSync: (filePath: string) => {
    const fileName = filePath.split("/").pop()!;
    if (!files.has(fileName)) throw new Error(`Missing fixture ${fileName}`);
    return files.get(fileName);
  },
}));

function releaseSource(version: string, title: string) {
  return `---
version: "${version}"
slug: "v${version}"
author: Ryan Le
date: "2026-12-02"
dateLabel: December 2, 2026
title: "${title}"
summary: A release summary.
overview:
  - A release highlight
---

## New

Release details.
`;
}

beforeEach(() => {
  vi.resetModules();
  files.clear();
  files.set("v9.md", releaseSource("0.9.0", "A tidier workspace"));
});

afterEach(() => vi.unstubAllEnvs());

describe("changelog file refresh", () => {
  it("picks up added, edited, and removed releases in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const { getChangelog, getLatestChangelogRelease, findChangelogRelease } =
      await import("@/lib/server/changelog");

    expect(getLatestChangelogRelease().releaseVersion).toBe("0.9.0");

    files.set("v19.md", releaseSource("0.19.0", "Shipping and follow-up"));
    expect(getLatestChangelogRelease().releaseVersion).toBe("0.19.0");
    expect(getChangelog().map((release) => release.releaseVersion)).toEqual([
      "0.19.0",
      "0.9.0",
    ]);
    expect(findChangelogRelease("v0.19.0")?.title).toBe(
      "Shipping and follow-up",
    );

    files.set("v19.md", releaseSource("0.19.0", "Updated shipping details"));
    expect(getLatestChangelogRelease().title).toBe("Updated shipping details");

    files.delete("v19.md");
    expect(getLatestChangelogRelease().releaseVersion).toBe("0.9.0");
    expect(findChangelogRelease("v0.19.0")).toBeUndefined();
  });

  it("keeps a deployment's release snapshot in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { getLatestChangelogRelease } =
      await import("@/lib/server/changelog");
    expect(getLatestChangelogRelease().releaseVersion).toBe("0.9.0");

    files.set("v19.md", releaseSource("0.19.0", "Shipping and follow-up"));
    expect(getLatestChangelogRelease().releaseVersion).toBe("0.9.0");
  });
});
