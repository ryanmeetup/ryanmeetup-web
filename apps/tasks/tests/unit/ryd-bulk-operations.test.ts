import { rydBulkDecisionSchema } from "@/lib/api-schema";
import { describe, expect, it } from "vitest";
import {
  rydEmailsSchema,
  rydLinkCreateSchema,
  rydProductionSchema,
} from "@/lib/api-schema/ryd";
import {
  RYD_BULK_BODY_BYTES,
  RYD_DECISION_BODY_BYTES,
  rydDecisionGroups,
  type RydBulkDecision,
  RYD_BULK_LIMIT,
  RYD_MAILTO_LIMIT,
  rydBlankEmailGroups,
  rydBodyBytes,
  rydContactGroups,
  rydProductionGroups,
} from "@/lib/ryd/bulk-operations";
import { rydMailtoHref, rydUnmatchedEmail } from "@/lib/ryd/emails";
import type { RydQueueOrder } from "@/lib/ryd/queue-types";

const operationId = "00000000-0000-4000-8000-000000000601";
const order = (id: string, stage = "sent-to-fulfillment") =>
  ({
    orderId: id,
    status: "verified",
    sentToFulfillment: stage !== "ready-to-send",
    productionSentAt: stage === "ready-to-send" ? null : "2026-10-20T12:00:00Z",
    productionStartedAt:
      stage === "in-production" ? "2026-10-21T08:00:00Z" : null,
    doneAt: stage === "done" ? "2026-10-21T12:00:00Z" : null,
  }) as RydQueueOrder;

describe("RY-D bounded operation contracts", () => {
  it("pins mixed backward moves in one atomic group", () => {
    expect(
      rydProductionGroups(
        [order("1", "done"), order("2"), order("3", "ready-to-send")],
        "back",
      ),
    ).toEqual([
      [
        { orderId: "1", from: "done", to: "sent-to-fulfillment" },
        { orderId: "2", from: "sent-to-fulfillment", to: "ready-to-send" },
      ],
    ]);
  });
  it("moves back through In production only when it was recorded", () => {
    const made = {
      ...order("made", "done"),
      productionStartedAt: "2026-10-21T08:00:00Z",
    };
    expect(
      rydProductionGroups(
        [made, order("skipped", "done"), order("making", "in-production")],
        "back",
      ),
    ).toEqual([
      [
        { orderId: "made", from: "done", to: "in-production" },
        { orderId: "skipped", from: "done", to: "sent-to-fulfillment" },
        { orderId: "making", from: "in-production", to: "sent-to-fulfillment" },
      ],
    ]);
  });
  it("starts production only for orders sent to fulfillment", () => {
    expect(
      rydProductionGroups(
        [
          order("ready", "ready-to-send"),
          order("sent"),
          order("making", "in-production"),
          order("done", "done"),
        ],
        "production",
      ),
    ).toEqual([
      [{ orderId: "sent", from: "sent-to-fulfillment", to: "in-production" }],
    ]);
  });
  it.each(["fulfillment", "production", "done", "back"] as const)(
    "bounds a large %s selection by count and encoded bytes",
    (action) => {
      const orders = Array.from({ length: 603 }, (_, i) =>
        order(
          `${i}${"界".repeat(60)}`,
          action === "back"
            ? "done"
            : action === "done" || action === "production"
              ? "sent-to-fulfillment"
              : "ready-to-send",
        ),
      );
      const groups = rydProductionGroups(orders, action);
      expect(groups.flat()).toHaveLength(603);
      for (const moves of groups) {
        const request = { operationId, moves };
        expect(moves.length).toBeLessThanOrEqual(RYD_BULK_LIMIT);
        expect(rydBodyBytes(request)).toBeLessThanOrEqual(RYD_BULK_BODY_BYTES);
        expect(rydProductionSchema(request)).toEqual(request);
      }
    },
  );
  it("never moves a done order forward or includes an unverified order", () => {
    expect(
      rydProductionGroups(
        [
          order("1", "done"),
          order("2"),
          order("3", "ready-to-send"),
          { ...order("4", "ready-to-send"), status: "pending" },
        ],
        "fulfillment",
      ),
    ).toEqual([
      [{ orderId: "3", from: "ready-to-send", to: "sent-to-fulfillment" }],
    ]);
  });
  it("marks only selected ready orders sent through the manual handoff action", () => {
    expect(
      rydProductionGroups(
        [
          order("ready", "ready-to-send"),
          order("already-sent"),
          { ...order("legacy-handoff"), productionSentAt: null },
        ],
        "fulfillment",
      ),
    ).toEqual([
      [{ orderId: "ready", from: "ready-to-send", to: "sent-to-fulfillment" }],
    ]);
  });
  it("completes orders sent to fulfillment or in production", () => {
    expect(
      rydProductionGroups(
        [
          order("ready", "ready-to-send"),
          { ...order("legacy-handoff"), productionSentAt: null },
          order("making", "in-production"),
        ],
        "done",
      ),
    ).toEqual([
      [
        { orderId: "legacy-handoff", from: "sent-to-fulfillment", to: "done" },
        { orderId: "making", from: "in-production", to: "done" },
      ],
    ]);
  });
  it("accepts the retired stage from older clients", () => {
    const request = {
      operationId,
      moves: [{ orderId: "1", from: "not-started", to: "in-production" }],
    };
    expect(rydProductionSchema(request)).toEqual(request);
  });
  it.each([true, false])(
    "bounds long contact addresses with draft=%s",
    (draft) => {
      const emails = Array.from(
        { length: 603 },
        (_, i) => `${i}${"a".repeat(300)}@example.test`,
      );
      const groups = rydContactGroups(
        [...emails, emails[0].toUpperCase(), "broken"],
        draft,
      );
      expect(groups.flat()).toEqual(emails);
      for (const group of groups) {
        const body = { operationId, emails: group };
        expect(group.length).toBeLessThanOrEqual(RYD_BULK_LIMIT);
        expect(rydBodyBytes(body)).toBeLessThanOrEqual(RYD_BULK_BODY_BYTES);
        expect(rydEmailsSchema(body)).toEqual(body);
        if (draft)
          expect(
            rydMailtoHref({ bcc: group, ...rydUnmatchedEmail() }).length,
          ).toBeLessThanOrEqual(RYD_MAILTO_LIMIT);
      }
    },
  );
  it("keeps a single oversized mail link available for copying", () => {
    const email = `${"é".repeat(290)}@example.test`;
    expect(rydContactGroups([email])).toEqual([[email]]);
    expect(
      rydMailtoHref({ bcc: [email], ...rydUnmatchedEmail() }).length,
    ).toBeGreaterThan(RYD_MAILTO_LIMIT);
  });
  it("rejects oversized or ambiguous production requests before dispatch", () => {
    const move = { orderId: "1", from: "not-started", to: "done" };
    for (const body of [
      { moves: [move] },
      { operationId, moves: [] },
      { operationId, moves: [move, move] },
      { operationId, moves: [{ ...move, from: "done" }] },
      { operationId, moves: [{ ...move, to: "shipped" }] },
      { operationId, moves: [move], extra: true },
      { operationId, moves: [{ ...move, extra: true }] },
      {
        operationId,
        moves: Array.from({ length: 101 }, (_, i) => ({
          ...move,
          orderId: String(i),
        })),
      },
    ])
      expect(rydProductionSchema(body)).toBeNull();
  });
  it("requires a contact operation key and enforces the body budget", () => {
    expect(rydEmailsSchema({ emails: ["a@example.test"] })).toBeNull();
    expect(rydEmailsSchema({ operationId, emails: [] })).toBeNull();
    expect(
      rydEmailsSchema({ operationId, emails: ["a@example.test"], extra: true }),
    ).toBeNull();
    expect(
      rydEmailsSchema({
        operationId,
        emails: Array.from(
          { length: 90 },
          (_, i) => `${i}${"a".repeat(300)}@example.test`,
        ),
      }),
    ).toBeNull();
  });
  it("accepts legacy single links and one bounded multi-response link", () => {
    expect(
      rydLinkCreateSchema({ submissionKey: "one", source: "manual" }),
    ).toEqual({ submissionKeys: ["one"], source: "manual" });
    expect(
      rydLinkCreateSchema({
        submissionKeys: ["one", "two", "one"],
        source: "manual",
      }),
    ).toEqual({ submissionKeys: ["one", "two"], source: "manual" });
    expect(
      rydLinkCreateSchema({
        submissionKeys: Array.from({ length: 101 }, (_, i) => `key${i}`),
        source: "manual",
      }),
    ).toBeNull();
    expect(
      rydLinkCreateSchema({
        submissionKeys: Array.from(
          { length: 99 },
          (_, i) => `${i}${"x".repeat(390)}`,
        ),
        source: "manual",
      }),
    ).toBeNull();
  });
});

describe("bounded RY-D review groups", () => {
  it("bounds Unicode cards and evidence by encoded bytes without losing orders", () => {
    const decisions: RydBulkDecision[] = Array.from({ length: 77 }, (_, i) => ({
      orderId: String(i),
      status: "verified",
      expectedStatus: "pending",
      card: {
        firstName: "Ryan",
        lastName: "Pérez",
        location: "東京",
        ryanSince: "1999",
      },
      submissionKeys: Array.from(
        { length: 100 },
        (_, key) => `${key}${"界".repeat(125)}`,
      ),
    }));
    const groups = rydDecisionGroups(decisions);
    expect(groups.length).toBeGreaterThan(1);
    expect(groups.flat()).toEqual(decisions);
    for (const group of groups) {
      expect(group.length).toBeLessThanOrEqual(RYD_BULK_LIMIT);
      expect(rydBodyBytes({ decisions: group })).toBeLessThanOrEqual(
        RYD_DECISION_BODY_BYTES,
      );
      expect(rydBulkDecisionSchema({ decisions: group })).toEqual({
        decisions: group,
      });
    }
  });
});

describe("blank RY-D email groups", () => {
  const buyer = (
    displayEmail: string,
    email = displayEmail.trim().toLowerCase(),
  ) => ({
    displayEmail,
    email,
  });

  it("emails each buyer once, as typed, and skips unusable addresses", () => {
    expect(
      rydBlankEmailGroups([
        buyer("Ryan@Example.com"),
        buyer("ryan@example.com"),
        buyer("not an email", "fox@example.com"),
        buyer("", ""),
        buyer("a@example.com,b@example.com", "a@example.com,b@example.com"),
      ]),
    ).toEqual([["Ryan@Example.com", "fox@example.com"]]);
  });

  it("splits large selections into links mail apps can open", () => {
    const buyers = Array.from({ length: 250 }, (_, i) =>
      buyer(`ryan.number.${i}@example.test`),
    );
    const groups = rydBlankEmailGroups(buyers);
    expect(groups.length).toBeGreaterThan(1);
    expect(groups.flat()).toEqual(buyers.map((row) => row.displayEmail));
    for (const group of groups) {
      expect(group.length).toBeLessThanOrEqual(RYD_BULK_LIMIT);
      expect(rydMailtoHref({ bcc: group }).length).toBeLessThanOrEqual(
        RYD_MAILTO_LIMIT,
      );
    }
  });
});
