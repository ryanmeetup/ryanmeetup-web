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
  it("lists releases newest first", () => {
    const changelog = getChangelog();
    const versions = changelog.map((release) => release.releaseVersion);
    expect(versions).toEqual(
      [...versions].sort((a, b) =>
        b.localeCompare(a, undefined, { numeric: true }),
      ),
    );
    expect(getLatestChangelogRelease()).toBe(changelog[0]);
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
