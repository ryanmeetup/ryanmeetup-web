import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/ryd/csv";
import { groupSubmissions, type RydSubmission } from "@/lib/ryd/matching";
import {
  rydUnmatchedCsv,
  rydUnmatchedFilename,
} from "@/lib/ryd/unmatched-export";

function response(
  key: string,
  patch: Partial<RydSubmission> = {},
): RydSubmission {
  return {
    key,
    legalName: "Ryan Pérez",
    email: "ryan@example.test",
    submittedAt: "October 21",
    submittedAtIso: "2026-10-21T12:00:00Z",
    fileIds: [],
    socialText: "",
    socialLinks: [],
    otherAnswers: [],
    ...patch,
  };
}

describe("RY-D unmatched spreadsheet", () => {
  it("writes one row per response with every question as a column", () => {
    const submitters = groupSubmissions([
      response("first", {
        fileIds: ["file-a", "file-a"],
        socialText: "@ryan",
        socialLinks: [
          {
            url: "https://instagram.com/ryan",
            label: "@ryan",
            platform: "instagram",
            handle: "ryan",
          },
        ],
        otherAnswers: [
          { question: "Extra detail", answer: "Gift" },
          { question: "Extra detail", answer: "For my son" },
        ],
      }),
      response("second", {
        email: "other@example.test",
        legalName: "=Other Ryan",
        otherAnswers: [{ question: "Order number", answer: "607227" }],
      }),
    ]);
    const csv = rydUnmatchedCsv(submitters, {
      "ryan@example.test": {
        attempts: 2,
        lastContactedAt: "2026-11-01T00:00:00Z",
      },
    });
    expect(csv.startsWith("﻿")).toBe(true);
    const { headers, rows } = parseCsv(csv);
    expect(headers).toEqual([
      "Submitted",
      "Legal name",
      "Email",
      "Social answer",
      "Social links",
      "Extra detail",
      "Order number",
      "Uploaded files",
      "Times contacted",
      "Last contacted",
      "Response ID",
    ]);
    expect(rows).toEqual([
      [
        "2026-10-21T12:00:00Z",
        "Ryan Pérez",
        "ryan@example.test",
        "'@ryan",
        "https://instagram.com/ryan",
        "Gift\nFor my son",
        "",
        "https://drive.google.com/file/d/file-a/view",
        "2",
        "2026-11-01T00:00:00Z",
        "first",
      ],
      [
        "2026-10-21T12:00:00Z",
        "'=Other Ryan",
        "other@example.test",
        "",
        "",
        "",
        "607227",
        "",
        "0",
        "",
        "second",
      ],
    ]);
  });

  it("dates the file by the workspace's day", () => {
    expect(
      rydUnmatchedFilename(
        new Date("2026-12-01T03:00:00Z"),
        "America/New_York",
      ),
    ).toBe("ry-d-unmatched-2026-11-30.csv");
  });
});
