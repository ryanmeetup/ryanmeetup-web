import { spreadsheetCsv } from "./csv";
import type { RydSubmitter } from "./matching";
import type { RydQueue } from "./queue-types";
import { rydSubmissionFileIds } from "./submission-view";

const FIXED_HEADERS = [
  "Submitted",
  "Legal name",
  "Email",
  "Social answer",
  "Social links",
] as const;

const TRAILING_HEADERS = [
  "Uploaded files",
  "Times contacted",
  "Last contacted",
  "Response ID",
] as const;

/** Where the reviewer's own Google account opens an uploaded file. */
export function rydDriveFileUrl(fileId: string) {
  return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`;
}

/**
 * Unmatched form responses as a spreadsheet, one row per response, in the
 * order the page lists them. Every other question the form asked gets its
 * own column, in the order it first appears, so no answer is dropped; a
 * question answered twice in one response keeps both answers in its cell.
 */
export function rydUnmatchedCsv(
  submitters: RydSubmitter[],
  contacts: RydQueue["contacts"],
) {
  const questions = [
    ...new Set(
      submitters.flatMap((submitter) =>
        submitter.submissions.flatMap((submission) =>
          submission.otherAnswers.map((entry) => entry.question),
        ),
      ),
    ),
  ];
  const rows = submitters.flatMap((submitter) => {
    const contact = contacts[submitter.email];
    return submitter.submissions.map((submission) => {
      const answers = new Map<string, string[]>();
      for (const { question, answer } of submission.otherAnswers)
        answers.set(question, [...(answers.get(question) ?? []), answer]);
      return [
        submission.submittedAtIso || submission.submittedAt,
        submission.legalName,
        submission.email,
        submission.socialText,
        submission.socialLinks.map((link) => link.url).join("\n"),
        ...questions.map((question) =>
          (answers.get(question) ?? []).join("\n"),
        ),
        rydSubmissionFileIds([submission]).map(rydDriveFileUrl).join("\n"),
        contact ? String(contact.attempts) : "0",
        contact?.lastContactedAt ?? "",
        submission.key,
      ];
    });
  });
  return spreadsheetCsv({
    headers: [...FIXED_HEADERS, ...questions, ...TRAILING_HEADERS],
    rows,
  });
}

/** `ry-d-unmatched-2026-11-30.csv`, dated by the workspace's day. */
export function rydUnmatchedFilename(now: Date, timeZone: string) {
  // en-CA formats as YYYY-MM-DD.
  return `ry-d-unmatched-${now.toLocaleDateString("en-CA", { timeZone })}.csv`;
}
