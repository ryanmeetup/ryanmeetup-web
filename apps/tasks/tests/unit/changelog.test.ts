import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  getChangelog,
  findChangelogRelease,
  getLatestChangelogRelease,
} from "@/lib/server/changelog";
import { changelogReleasePath } from "@/lib/changelog";

describe("changelog", () => {
  it("keeps the approved versions in newest-first order", () => {
    const changelog = getChangelog();
    expect(changelog.map((release) => release.version)).toEqual([
      "TASK v0.19.0",
      "TASK v0.18.0",
      "TASK v0.17.0",
      "TASK v0.16.0",
      "TASK v0.15.0",
      "TASK v0.14.0",
      "TASK v0.13.0",
      "TASK v0.12.0",
      "TASK v0.11.0",
      "TASK v0.10.0",
      "TASK v0.9.0",
      "TASK v0.8.1",
      "TASK v0.8.0",
      "TASK v0.7.0",
      "TASK v0.6.0",
      "TASK v0.5.0",
      "TASK v0.4.0",
      "TASK v0.3.0",
      "TASK v0.2.0",
      "TASK v0.1.0",
    ]);
    expect(getLatestChangelogRelease().version).toBe("TASK v0.19.0");
    // 1.0.0 is the first release out of beta, so nothing published yet claims it.
    expect(changelog.every((release) => release.prerelease)).toBe(true);
    expect(changelog.every((release) => release.author === "Ryan Le")).toBe(
      true,
    );
    expect(changelog.every((release) => release.content.length > 0)).toBe(true);
  });

  it("builds and resolves stable release paths", () => {
    for (const release of getChangelog()) {
      expect(changelogReleasePath(release)).toBe(`/changelog/${release.slug}`);
      expect(findChangelogRelease(release.slug)).toBe(release);
    }
    expect(findChangelogRelease("not-a-release")).toBeUndefined();
  });

  it("keeps the app package on the latest public release", () => {
    const packageJson = JSON.parse(
      readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
    ) as { version: string };

    expect(packageJson.version).toBe(
      getLatestChangelogRelease().releaseVersion,
    );
  });
});
