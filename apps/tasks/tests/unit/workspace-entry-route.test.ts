import { describe, expect, it } from "vitest";
import {
  authCallbackDestination,
  onboardingHref,
  safeWorkspaceReturnPath,
  workspaceEntryRedirect,
} from "@/lib/workspace/entry-route";

describe("workspace entry routes", () => {
  it("keeps a local workspace destination through onboarding", () => {
    expect(onboardingHref("/projects?archived=true")).toBe(
      "/profile?reason=onboarding&next=%2Fprojects%3Farchived%3Dtrue",
    );
  });

  it.each([
    undefined,
    "https://example.com",
    "//example.com",
    "/login",
    "/profile?reason=onboarding",
    "/auth/callback",
    "/account-error?reason=profile",
    "/\\example.com",
    "/\\/example.com",
    "/\t/example.com",
    "/\n/example.com",
    "/./login",
    "/projects/../profile",
  ])("rejects an unsafe return destination: %j", (value) => {
    expect(safeWorkspaceReturnPath(value)).toBe("/");
  });

  it("keeps a local destination with its query and hash", () => {
    expect(safeWorkspaceReturnPath("/projects?archived=true#top")).toBe(
      "/projects?archived=true#top",
    );
  });

  it("sends an auth callback with an off-site next to the workspace", () => {
    expect(authCallbackDestination("/\\example.com")).toBe("/");
  });

  it("keeps password recovery separate from workspace onboarding", () => {
    expect(authCallbackDestination("/reset-password")).toBe("/reset-password");
    expect(authCallbackDestination(undefined)).toBe(
      "/profile?reason=onboarding&next=%2F",
    );
  });

  it("distinguishes missing provisioning from incomplete onboarding", () => {
    expect(
      workspaceEntryRedirect({
        allowIncomplete: false,
        hasProfile: false,
        onboardingCompleted: false,
        returnTo: "/projects",
      }),
    ).toBe("/account-error?reason=profile");
    expect(
      workspaceEntryRedirect({
        allowIncomplete: false,
        hasProfile: true,
        onboardingCompleted: false,
        returnTo: "/projects",
      }),
    ).toBe("/profile?reason=onboarding&next=%2Fprojects");
    expect(
      workspaceEntryRedirect({
        allowIncomplete: false,
        hasProfile: true,
        onboardingCompleted: true,
        returnTo: "/projects",
      }),
    ).toBeNull();
  });
});
