import { createCipheriv, randomBytes } from "node:crypto";

const FORM = "f".repeat(30);
const SHEET = "synthetic-response-sheet";
const SNAPSHOT = "00000000-0000-4000-8000-000000000801";
const RESPONSE = "synthetic-response-801";
const EMAIL = "ryan.fixture@example.test";
const NOW = "2026-10-21T16:00:00.000Z";
const headers = ["Timestamp", "Your email", "Legal name", "Verified?"];

/** Stateful transport double, enabled only by the separate RY-D test config.
 * It exercises the real Next page/routes; Postgres invariants have pgTAP tests.
 */
export function createRydFixture(json, readBody, profile) {
  let state;
  let revision = 0;
  let snapshotSequence = 0;
  function reset(options = {}) {
    snapshotSequence = 0;
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", Buffer.alloc(32, 8), iv);
    const token = Buffer.concat([
      cipher.update("synthetic-refresh", "utf8"),
      cipher.final(),
    ]);
    profile.app_role = options.role === "owner" ? "owner" : "member";
    state = {
      enabled: options.enabled !== false,
      denied: options.role === "denied",
      // A fulfillment partner: a guest-tier member granted only RY-D.
      guest: options.role === "partner",
      ambiguousForm: options.ambiguousForm === true,
      legalName: options.legalName ?? "Ryan Fixture",
      evidenceFiles: options.evidenceFiles ?? [],
      legacyBatch: options.legacyBatch === true,
      settings: {
        id: true,
        form_id: FORM,
        fulfillment_email: "fulfillment@example.test",
        upload_reminder_enabled: options.uploadReminder === true,
      },
      integration: {
        id: "ryd_google",
        encrypted_refresh_token: [
          "v1",
          iv.toString("base64url"),
          cipher.getAuthTag().toString("base64url"),
          token.toString("base64url"),
        ].join("."),
        account_email: "form@example.test",
        connected_by: profile.id,
        connected_at: NOW,
        updated_at: new Date(Date.parse(NOW) + ++revision).toISOString(),
      },
      orders: [],
      links: [],
      imports: [],
      batches: [],
      snapshot: null,
      snapshotHistory: [],
      calls: [],
      tableRequests: [],
      sheetWrites: [],
      ticked: false,
    };
  }
  reset();
  const error = (response, code, message, status = 409) =>
    json(response, status, { code, message });
  const changedOrder = (order) => ({
    ...order,
    updated_at: new Date(Date.parse(order.updated_at) + 1000).toISOString(),
  });
  const publicOrder = (order) => ({
    order_id: order.order_id,
    status: order.status,
    note: order.note,
    decided_at: order.decided_at,
    decided_by: order.decided_by,
    updated_at: order.updated_at,
    card_first_name: order.card_first_name ?? null,
    card_last_name: order.card_last_name ?? null,
    card_location: order.card_location ?? null,
    card_ryan_since: order.card_ryan_since ?? null,
    linked_keys: state.links
      .filter((link) => link.order_id === order.order_id)
      .map((link) => link.submission_key),
  });
  const eligible = (order) =>
    order.status === "verified" &&
    !order.cleared_batch_id &&
    !order.production_sent_at &&
    !order.done_at;
  const snapshotReady = () =>
    state.snapshot?.state === "prepared" &&
    state.snapshot.order_rows.length === state.snapshot.verified_ids.length &&
    state.snapshot.verified_ids.every((id) =>
      state.orders.some((o) => o.order_id === id && eligible(o)),
    );
  function createSnapshot(orders) {
    if (state.snapshot) state.snapshotHistory.push(state.snapshot);
    state.snapshot = {
      id:
        snapshotSequence++ === 0
          ? SNAPSHOT
          : `00000000-0000-4000-8000-${String(801 + snapshotSequence).padStart(12, "0")}`,
      state: "prepared",
      recipient: state.settings.fulfillment_email,
      headers: state.imports.at(-1).headers,
      order_rows: orders.map((o) => ({ ...o })),
      verified_ids: orders
        .filter((o) => o.status === "verified")
        .map((o) => o.order_id),
      response_keys: state.links
        .filter((link) =>
          orders.some((order) => order.order_id === link.order_id),
        )
        .map((link) => link.submission_key),
      form_id: FORM,
      prepared_at: NOW,
    };
  }
  function reviewOrder(orderId, patch, keys = [], knownKeys = null) {
    const index = state.orders.findIndex((order) => order.order_id === orderId);
    const order = state.orders[index];
    const refuse = (code, message) => ({ error: { code, message } });
    if (!order) return refuse("RY404", "Order missing");
    if (
      (patch.expectedStatus && patch.expectedStatus !== order.status) ||
      (patch.expectedUpdatedAt && patch.expectedUpdatedAt !== order.updated_at)
    )
      return refuse(
        "RY409",
        "This order changed while you were reviewing it. Refresh and review it again.",
      );
    if (
      knownKeys &&
      (order.cleared_batch_id || order.production_sent_at || order.done_at)
    )
      return refuse("RY409", "This order is already with fulfillment or done.");
    if (knownKeys && keys.some((key) => !knownKeys.includes(key)))
      return refuse("RY409", "A response is no longer in the configured form.");
    if (
      keys.some((key) =>
        state.links.some(
          (link) => link.submission_key === key && link.order_id !== orderId,
        ),
      )
    )
      return refuse("RY409", "That response is already linked to an order.");
    const card = patch.card;
    // As the database does: a sent card changes only when unlocked, a done
    // card never.
    const cardChanged =
      card &&
      (card.firstName !== order.card_first_name ||
        card.lastName !== order.card_last_name ||
        card.location !== order.card_location ||
        card.ryanSince !== order.card_ryan_since);
    if (cardChanged && order.done_at)
      return refuse("RY409", "This order is done. Its card cannot be changed.");
    if (
      cardChanged &&
      !patch.unlockCard &&
      (order.cleared_batch_id || order.production_sent_at)
    )
      return refuse(
        "RY409",
        "This card has already gone to fulfillment. Unlock it to change it.",
      );
    const next = {
      ...order,
      ...(card
        ? {
            card_first_name: card.firstName,
            card_last_name: card.lastName,
            card_location: card.location,
            card_ryan_since: card.ryanSince,
          }
        : {}),
    };
    if (
      patch.status === "verified" &&
      !(
        next.card_first_name &&
        next.card_last_name &&
        next.card_location &&
        /^\d{4}$/.test(next.card_ryan_since ?? "")
      )
    )
      return refuse(
        "RY400",
        "Fill in every line of the card, with a four-digit Ryan since year, before verifying.",
      );
    state.orders[index] = changedOrder({
      ...next,
      status: patch.status ?? order.status,
      note: patch.note ?? order.note,
      decided_at: NOW,
      decided_by: profile.id,
    });
    for (const key of keys)
      if (
        !state.links.some(
          (link) => link.submission_key === key && link.order_id === orderId,
        )
      )
        state.links.push({ order_id: orderId, submission_key: key });
    return { result: { ok: true, order: publicOrder(state.orders[index]) } };
  }
  return async function handle(request, response, url, { single }) {
    const path = url.pathname;
    if (path === "/__ryd/reset") {
      reset(await readBody(request));
      json(response, 200, { ok: true });
      return true;
    }
    if (path === "/__ryd/order-revision") {
      const { orderId } = await readBody(request);
      state.orders = state.orders.map((order) =>
        order.order_id === orderId ? changedOrder(order) : order,
      );
      json(response, 200, { ok: true });
      return true;
    }
    if (path === "/__ryd/age-done") {
      const { orderId } = await readBody(request);
      state.orders = state.orders.map((order) =>
        order.order_id === orderId
          ? {
              ...order,
              production_sent_at: "2025-01-01T00:00:00.000Z",
              done_at: "2025-01-02T00:00:00.000Z",
            }
          : order,
      );
      json(response, 200, { ok: true });
      return true;
    }
    if (path === "/__ryd/form-name") {
      state.legalName = (await readBody(request)).legalName;
      json(response, 200, { ok: true });
      return true;
    }
    if (path === "/__ryd/state") {
      json(response, 200, {
        orders: state.orders,
        calls: state.calls,
        tableRequests: state.tableRequests,
        sheetWrites: state.sheetWrites,
        snapshot: state.snapshot,
        batches: state.batches,
      });
      return true;
    }
    if (path === "/__ryd/google") {
      const call = await readBody(request);
      const target = new URL(call.url);
      if (target.hostname === "oauth2.googleapis.com")
        json(response, 200, {
          access_token: "synthetic-google-token",
          expires_in: 3600,
        });
      else if (
        target.hostname === "forms.googleapis.com" &&
        target.pathname === `/v1/forms/${FORM}`
      )
        json(response, 200, {
          formId: FORM,
          info: { title: "Synthetic RY-D form" },
          linkedSheetId: SHEET,
          items: [
            {
              title: "Your email",
              questionItem: { question: { questionId: "email" } },
            },
            {
              title: "Legal name",
              questionItem: { question: { questionId: "name" } },
            },
            {
              title: "Social profile",
              questionItem: { question: { questionId: "social" } },
            },
            ...(state.evidenceFiles.length
              ? [
                  {
                    title: "Uploaded evidence",
                    questionItem: {
                      question: { questionId: "files", fileUploadQuestion: {} },
                    },
                  },
                ]
              : []),
            ...(state.ambiguousForm
              ? [
                  {
                    title: "Full name",
                    questionItem: { question: { questionId: "otherName" } },
                  },
                  {
                    title: "Alternative email",
                    questionItem: { question: { questionId: "otherEmail" } },
                  },
                ]
              : []),
          ],
        });
      else if (
        target.hostname === "forms.googleapis.com" &&
        target.pathname === `/v1/forms/${FORM}/responses`
      )
        json(response, 200, {
          responses: [
            {
              responseId: RESPONSE,
              lastSubmittedTime: NOW,
              answers: {
                email: { textAnswers: { answers: [{ value: EMAIL }] } },
                name: {
                  textAnswers: { answers: [{ value: state.legalName }] },
                },
                ...(state.evidenceFiles.length
                  ? {
                      files: {
                        fileUploadAnswers: {
                          answers: state.evidenceFiles.map((fileId) => ({
                            fileId,
                          })),
                        },
                      },
                    }
                  : {}),
                ...(state.ambiguousForm
                  ? {
                      otherName: {
                        textAnswers: { answers: [{ value: "Ryan Other" }] },
                      },
                      otherEmail: {
                        textAnswers: {
                          answers: [{ value: "other@example.test" }],
                        },
                      },
                    }
                  : {}),
                social: {
                  textAnswers: {
                    answers: [{ value: "https://instagram.com/ryanfixture" }],
                  },
                },
              },
            },
          ],
        });
      else if (
        target.hostname === "sheets.googleapis.com" &&
        target.pathname === `/v4/spreadsheets/${SHEET}`
      )
        json(response, 200, {
          properties: { timeZone: "America/New_York" },
          sheets: [
            { properties: { sheetId: 0, title: "Summary", sheetType: "GRID" } },
            {
              properties: {
                sheetId: 77,
                title: "Responses",
                sheetType: "GRID",
              },
            },
          ],
        });
      else if (target.pathname.endsWith("/values:batchGetByDataFilter")) {
        const body = JSON.parse(call.body);
        json(response, 200, {
          valueRanges: body.dataFilters.map((filter) => ({
            dataFilters: [filter],
            valueRange: {
              values:
                filter.gridRange.sheetId === 0
                  ? [["Summary"]]
                  : filter.gridRange.endRowIndex === 1
                    ? [[...headers, "Social profile"]]
                    : [
                        [...headers, "Social profile"],
                        [
                          Date.UTC(2026, 9, 21, 12) / 86_400_000 + 25_569,
                          EMAIL,
                          "Ryan Fixture",
                          state.ticked ? "✅" : "",
                          "https://instagram.com/ryanfixture",
                        ],
                      ],
            },
          })),
        });
      } else if (target.pathname.endsWith("/values:batchUpdateByDataFilter")) {
        const body = JSON.parse(call.body);
        state.sheetWrites.push(body);
        state.ticked = true;
        json(response, 200, { totalUpdatedCells: body.data.length });
      } else
        error(
          response,
          "FIXTURE_UNHANDLED",
          "Unexpected Google fixture request",
          500,
        );
      return true;
    }
    if (path === "/rest/v1/instance_settings") {
      const row = { ryd_enabled: state.enabled };
      json(response, 200, single ? row : [row]);
      return true;
    }
    if (path === "/rest/v1/rpc/is_app_owner") {
      json(response, 200, profile.app_role === "owner");
      return true;
    }
    if (path === "/rest/v1/rpc/is_guest") {
      json(response, 200, state.guest === true);
      return true;
    }
    if (path === "/rest/v1/rpc/can_view_workspace_area") {
      const body = await readBody(request);
      // A partner works the queue without RY-D Settings.
      json(
        response,
        200,
        !state.denied &&
          !(state.guest && body.requested_area === "ryd-settings"),
      );
      return true;
    }
    if (path === "/rest/v1/rpc/accessible_workspace_areas") {
      const body = await readBody(request);
      json(
        response,
        200,
        (body.requested_areas ?? []).filter((area) =>
          state.guest ? area === "ryd" : area !== "ryd" || !state.denied,
        ),
      );
      return true;
    }
    if (path.startsWith("/rest/v1/rpc/ryd_")) {
      const name = path.split("/").at(-1);
      const body = await readBody(request);
      if (name === "ryd_fulfillment_is_ready") {
        json(response, 200, snapshotReady());
        return true;
      }
      state.calls.push({ name, body });
      if (
        state.denied ||
        !state.enabled ||
        body.requested_actor !== profile.id
      ) {
        error(response, "42501", "RY-D access is required.", 403);
        return true;
      }
      if (name === "ryd_import_orders") {
        const payload = body.requested_payload;
        const imported = {
          id: "00000000-0000-4000-8000-000000000802",
          headers: payload.headers,
          uploaded_at: NOW,
        };
        state.imports.push(imported);
        for (const order of payload.orders)
          state.orders.push({
            order_id: order.orderId,
            sales_order: order.salesOrder,
            ordered_at: order.orderedAt,
            first_name: order.firstName,
            last_name: order.lastName,
            email: order.email,
            raw: order.raw,
            status: order.verified ? "verified" : "pending",
            note: null,
            decided_at: null,
            decided_by: null,
            cleared_batch_id: null,
            last_emailed_at: null,
            created_at: NOW,
            updated_at: NOW,
            production_sent_at: null,
            production_started_at: null,
            done_at: null,
          });
        if (state.legacyBatch) {
          createSnapshot(state.orders);
          state.legacyBatch = false;
        }
        json(response, 200, {
          ok: true,
          rowCount: payload.orders.length,
          newCount: payload.orders.length,
          existingCount: 0,
          duplicateCount: payload.duplicateCount,
          preverifiedCount: 0,
        });
      } else if (
        name === "ryd_link_submissions" ||
        name === "ryd_change_submission"
      ) {
        const keys = body.requested_keys ?? [body.requested_key];
        for (const key of keys)
          state.links.push({
            order_id: body.requested_order,
            submission_key: key,
          });
        json(response, 200, { ok: true, changed: true });
      } else if (name === "ryd_review_orders") {
        const reviews = [];
        const failures = [];
        for (const {
          orderId,
          submissionKeys = [],
          ...patch
        } of body.requested_decisions) {
          const reviewed = reviewOrder(
            orderId,
            patch,
            submissionKeys,
            body.requested_known_keys,
          );
          if (reviewed.error)
            failures.push({ orderId, message: reviewed.error.message });
          else
            reviews.push({
              result: reviewed.result,
              linkedKeys: submissionKeys,
            });
        }
        json(response, 200, { reviews, failures });
      } else if (name === "ryd_review_order") {
        const reviewed = reviewOrder(
          body.requested_order,
          body.requested_patch,
          body.requested_keys,
        );
        if (reviewed.error)
          error(response, reviewed.error.code, reviewed.error.message);
        else json(response, 200, reviewed.result);
      } else if (name === "ryd_generate_fulfillment") {
        const ids = [...new Set(body.requested_orders)];
        if (
          ids.some(
            (id) =>
              !state.orders.some(
                (order) => order.order_id === id && eligible(order),
              ),
          )
        ) {
          error(
            response,
            "RY409",
            "Some selected orders are no longer ready to send.",
          );
          return true;
        }
        json(response, 200, {
          recipient: state.settings.fulfillment_email,
          generated_at: NOW,
          headers: state.imports.at(-1).headers,
          order_rows: state.orders
            .filter((order) => ids.includes(order.order_id))
            .map((order) => ({ ...order })),
        });
      } else if (name === "ryd_record_reminders") {
        // Mirrors the database: only orders still waiting on the buyer count.
        const marked = body.requested_targets.filter(({ orderId }) => {
          const order = state.orders.find((o) => o.order_id === orderId);
          if (
            !order ||
            !["pending", "needs_info"].includes(order.status) ||
            order.cleared_batch_id
          )
            return false;
          order.last_emailed_at = NOW;
          return true;
        });
        json(response, 200, {
          markedCount: marked.length,
          skippedCount: body.requested_targets.length - marked.length,
          sentAt: NOW,
        });
      } else if (name === "ryd_move_production") {
        const orders = [];
        for (const move of body.requested_moves) {
          const order = state.orders.find((o) => o.order_id === move.orderId);
          // Mirrors the database, which reads the retired stage as Ready to send.
          const to = move.to === "not-started" ? "ready-to-send" : move.to;
          if (to === "sent-to-fulfillment" && !order.cleared_batch_id) {
            order.cleared_batch_id = body.requested_operation;
            state.batches.push({
              recipient: null,
              order_count: 1,
              verified_count: 1,
              sent_at: NOW,
            });
          }
          if (to === "ready-to-send") order.cleared_batch_id = null;
          order.production_sent_at =
            to === "ready-to-send" ? null : (order.production_sent_at ?? NOW);
          order.production_started_at =
            to === "in-production"
              ? (order.production_started_at ?? NOW)
              : to === "done"
                ? (order.production_started_at ?? null)
                : null;
          order.done_at = to === "done" ? NOW : null;
          orders.push({
            orderId: order.order_id,
            sentToFulfillment: Boolean(order.cleared_batch_id),
            productionSentAt: order.production_sent_at,
            productionStartedAt: order.production_started_at,
            doneAt: order.done_at,
            updatedAt: order.updated_at,
          });
        }
        json(response, 200, { movedCount: orders.length, orders });
      } else error(response, "FIXTURE_UNHANDLED", `Unhandled RPC ${name}`, 500);
      return true;
    }
    if (path.startsWith("/rest/v1/ryd_")) {
      const table = path.slice("/rest/v1/".length);
      state.tableRequests.push({ table, method: request.method });
      if (table === "ryd_settings" && request.method === "POST") {
        Object.assign(state.settings, await readBody(request));
        json(response, 200, single ? state.settings : [state.settings]);
        return true;
      }
      const collections = {
        ryd_settings: [state.settings],
        ryd_google_integrations: [state.integration],
        ryd_orders: state.orders,
        ryd_order_submissions: state.links,
        ryd_imports: state.imports,
        ryd_fulfillment_batches: state.batches,
        ryd_fulfillment_snapshots: [
          ...state.snapshotHistory,
          ...(state.snapshot ? [state.snapshot] : []),
        ],
        ryd_dismissed_submissions: [],
        ryd_submitter_contacts: [],
      };
      if (!(table in collections)) {
        error(response, "FIXTURE_UNHANDLED", `Unhandled table ${table}`, 500);
        return true;
      }
      let rows = collections[table];
      for (const [key, value] of url.searchParams)
        if (value.startsWith("eq."))
          rows = rows.filter((row) => String(row[key]) === value.slice(3));
        else if (value.startsWith("lt."))
          rows = rows.filter(
            (row) => row[key] != null && row[key] < value.slice(3),
          );
      if (url.searchParams.get("cleared_batch_id") === "not.is.null")
        rows = rows.filter((row) => row.cleared_batch_id);
      if (request.method === "HEAD") {
        response.writeHead(200, { "content-range": `0-0/${rows.length}` });
        response.end();
        return true;
      }
      if (url.searchParams.get("limit") === "1") rows = rows.slice(-1);
      json(response, 200, single ? (rows[0] ?? null) : rows);
      return true;
    }
    return false;
  };
}
