"use client";

import { useEffect, useMemo, useState } from "react";
import { usePagination, useQueryParamState } from "@ryanmeetup/hooks";
import {
  Button,
  ErrorCallout,
  FilterChip,
  IconButton,
  ManagementSurface,
  toast,
  Tooltip,
} from "@ryanmeetup/ui";
import type { IconType } from "react-icons";
import {
  FiAlertTriangle,
  FiInbox,
  FiPhoneOutgoing,
  FiRefreshCw,
  FiSettings,
  FiShoppingBag,
  FiTruck,
  FiUpload,
} from "react-icons/fi";
import {
  CountBadge,
  MetricLinkCard,
  WorkspacePageShell,
  type MetricBreakdownItem,
} from "@/components/global";
import { errorMessage } from "@/lib/presentation";
import { RYD_STATUS_LABELS, type RydOrderStatus } from "@/lib/ryd/orders";
import {
  reconcileRydQueue,
  type RydQueueChange,
} from "@/lib/ryd/queue-reconciliation";
import type { RydQueue } from "@/lib/ryd/queue-types";
import {
  claimedElsewhere,
  followUpOrders,
  rydCounts,
  rydCardFilter,
  rydSortParam,
  rydStatusParam,
  rydView,
  unmatchedSubmitters,
  type RydStatusParam,
  type RydView,
} from "@/lib/ryd/queue-view";
import {
  RYD_FULFILLMENT_LABELS,
  RYD_FULFILLMENT_SHORT_LABELS,
  RYD_FULFILLMENT_STAGES,
  rydFulfillmentCounts,
  rydFulfillmentParam,
} from "@/lib/ryd/fulfillment-view";
import type { WorkspaceData } from "@/lib/workspace/workspace-types";
import { RydSettingsDialog, RydUploadDialog } from "./RydDialogs";
import { RydTrackingDialog } from "./RydTrackingDialog";
import { RydFulfillmentFilters } from "./RydFulfillmentFilters";
import { RydOrderDialog } from "./RydOrderDialog";
import { RydOrdersSection } from "./RydOrdersSection";
import {
  RYD_FULFILLMENT_ICONS,
  RYD_STATUS_ICONS,
  RYD_STATUS_TONES,
} from "./RydStatusChip";
import { RydUnmatchedSection } from "./RydUnmatchedSection";
import { useRydQueueController } from "./useRydQueueController";

const GOOGLE_MESSAGES: Record<string, [ok: boolean, message: string]> = {
  connected: [true, "Google connected. The form's answers are in."],
  scopes: [
    false,
    "Google connected without every permission. Reconnect and leave all the boxes ticked.",
  ],
  "refresh-token": [
    false,
    "Google didn't hand over a lasting sign-in. Remove the app from your Google account's connections and connect again.",
  ],
  unavailable: [false, "Google sign-in isn't configured on this instance."],
  invalid: [false, "That Google sign-in expired. Try connecting again."],
  auth: [false, "You need RY-D Settings access to connect Google."],
  failed: [false, "Google couldn't be connected. Try again."],
};

const VIEW_LABELS: Record<RydView, string> = {
  queue: "Orders",
  "follow-up": "Follow-up",
  unmatched: "Unmatched submissions",
};

const VIEW_ICONS: Record<RydView, IconType> = {
  queue: FiShoppingBag,
  "follow-up": FiPhoneOutgoing,
  unmatched: FiInbox,
};

/** The stat cards double as the status filter, in this order. */
const STAT_CARDS: {
  status: RydOrderStatus;
  param: RydStatusParam;
  label: string;
  mobileLabel: string;
}[] = [
  {
    status: "pending",
    param: "pending",
    label: RYD_STATUS_LABELS.pending,
    mobileLabel: "Pending",
  },
  {
    status: "verified",
    param: "verified",
    label: RYD_STATUS_LABELS.verified,
    mobileLabel: "Verified",
  },
  {
    status: "rejected",
    param: "cancelled",
    label: RYD_STATUS_LABELS.rejected,
    mobileLabel: "Cancelled",
  },
];

export function RydPageClient({
  initialData,
  initialQueue,
  googleConfigured,
  canManageSettings,
}: {
  initialData: WorkspaceData;
  initialQueue: RydQueue;
  googleConfigured: boolean;
  /** RY-D Settings is locked separately from the queue. */
  canManageSettings: boolean;
}) {
  const [data, setData] = useState(initialData);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { queue, refresh, refreshState, reconcile, showOlderDone } =
    useRydQueueController(initialQueue);
  const [dialog, setDialog] = useState<
    "upload" | "tracking" | "settings" | null
  >(null);
  const [viewParam, setViewParam] = useQueryParamState("view");
  const [statusParam, setStatusParam] = useQueryParamState("status");
  const [productionParam, setProductionParam] =
    useQueryParamState("production");
  const [sortParam, setSortParam] = useQueryParamState("sort");
  const [cardParam, setCardParam] = useQueryParamState("card");
  const [openOrderId, setOpenOrderId] = useQueryParamState("order");
  const [googleParam, setGoogleParam] = useQueryParamState("google");
  // Kept here so a selection survives switching views.
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [selectedSubmitterKeys, setSelectedSubmitterKeys] = useState<
    ReadonlySet<string>
  >(new Set());
  const view = rydView(viewParam);
  // Follow-up and Unmatched live inside the Pending group.
  const status = view === "queue" ? rydStatusParam(statusParam) : "pending";
  const producing = view === "queue" && status === "verified";
  const production = producing ? rydFulfillmentParam(productionParam) : null;
  const { setPage } = usePagination();

  // Clicking a card shows that status; clicking it again shows every order.
  function filterByStatus(param: RydStatusParam) {
    const next = view === "queue" && status === param ? "all" : param;
    setViewParam("");
    setStatusParam(next === "pending" ? "" : next);
    setProductionParam("");
    setPage(1);
  }

  // The OAuth callback lands back here with its outcome in the query string.
  useEffect(() => {
    const outcome = GOOGLE_MESSAGES[googleParam];
    if (!outcome) return;
    if (outcome[0]) toast.success(outcome[1]);
    else toast.error(outcome[1]);
    setGoogleParam("");
  }, [googleParam, setGoogleParam]);

  const counts = useMemo(() => rydCounts(queue.orders), [queue.orders]);
  const followUp = useMemo(() => followUpOrders(queue), [queue]);
  const unmatched = useMemo(() => unmatchedSubmitters(queue), [queue]);
  const stageCounts = useMemo(
    () => rydFulfillmentCounts(queue.orders),
    [queue.orders],
  );
  // Orders still in play: pending, plus verified ones short of Done. Built
  // from the cards' own numbers so the badge always agrees with them.
  const verifiedOpen = counts.verified - stageCounts.done;
  const activeCount = counts.pending + verifiedOpen;
  // The same numbers as each card's sub-view chips, so the two always agree.
  const breakdowns: Partial<Record<RydOrderStatus, MetricBreakdownItem[]>> = {
    pending: (["follow-up", "unmatched"] as const).map((key) => {
      const Icon = VIEW_ICONS[key];
      return {
        key,
        label: VIEW_LABELS[key],
        shortLabel: key === "unmatched" ? "Unmatched" : undefined,
        icon: <Icon className="h-3 w-3" />,
        value: key === "follow-up" ? followUp.length : unmatched.length,
      };
    }),
    verified: RYD_FULFILLMENT_STAGES.map((stage) => {
      const Icon = RYD_FULFILLMENT_ICONS[stage];
      return {
        key: stage,
        label: RYD_FULFILLMENT_LABELS[stage],
        shortLabel: RYD_FULFILLMENT_SHORT_LABELS[stage],
        icon: <Icon className="h-3 w-3" />,
        value: stageCounts[stage],
      };
    }),
  };
  const openOrder = queue.orders.find((order) => order.orderId === openOrderId);

  function applyChange(change: RydQueueChange) {
    reconcile((current) => reconcileRydQueue(current, change));
  }

  const sheetNotice =
    queue.sheet.status === "ok"
      ? queue.sheet.warnings?.join(" ") || null
      : queue.sheet.status === "error"
        ? queue.sheet.message
        : queue.sheet.status === "unconfigured"
          ? "Add the RY-dentification form in RY-D settings to see what buyers sent."
          : "Connect the Google account that owns the RY-dentification form to see what buyers sent.";

  return (
    <>
      <WorkspacePageShell
        data={data}
        setData={setData}
        demoMode={false}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        contentClassName="p-3 sm:p-6 lg:p-6 xl:p-8"
      >
        <ManagementSurface
          title={
            <>
              RY-D Verification{" "}
              <Tooltip
                content={`Orders still in play: ${counts.pending} pending and ${verifiedOpen} verified but not done yet. Done and cancelled orders aren't counted.`}
                placement="bottom"
              >
                {/* Focusable so keyboard users can open the tooltip too. */}
                <span
                  tabIndex={0}
                  className="cursor-help rounded-full focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:outline-none dark:focus-visible:ring-white/40"
                >
                  <CountBadge size="lg" label="open order" hideLabel>
                    {activeCount}
                  </CountBadge>
                </span>
              </Tooltip>
            </>
          }
          description="Match each RY-D order to what the buyer sent the RY-dentification form, decide, then send fulfillment the orders they can start."
          actions={
            <div className="flex w-full items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="min-w-0 flex-1 sm:flex-none"
                leftIcon={<FiUpload aria-hidden />}
                aria-label="Upload orders"
                onClick={() => setDialog("upload")}
              >
                {/* Both labels fit a phone's header on one line each. */}
                <span className="sm:hidden">Orders</span>
                <span className="hidden sm:inline">Upload orders</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="min-w-0 flex-1 sm:flex-none"
                leftIcon={<FiTruck aria-hidden />}
                aria-label="Upload tracking"
                onClick={() => setDialog("tracking")}
              >
                {/* Both labels fit a phone's header on one line each. */}
                <span className="sm:hidden">Tracking</span>
                <span className="hidden sm:inline">Upload tracking</span>
              </Button>
              <IconButton
                label={refreshState.pending ? "Refreshing..." : "Refresh"}
                disabled={refreshState.pending}
                onClick={() => void refresh().catch(() => {})}
              >
                <FiRefreshCw
                  aria-hidden
                  className={`h-4 w-4 ${refreshState.pending ? "animate-spin motion-reduce:animate-none" : ""}`}
                />
              </IconButton>
              {canManageSettings && (
                <IconButton
                  label="Settings"
                  onClick={() => setDialog("settings")}
                >
                  <FiSettings aria-hidden className="h-4 w-4" />
                </IconButton>
              )}
            </div>
          }
        >
          <div className="space-y-6">
            <div className="empty:hidden">
              {refreshState.pending && (
                <p
                  role="status"
                  className="text-sm text-black/70 dark:text-white/70"
                >
                  Refreshing orders and form responses...
                </p>
              )}
              {refreshState.error != null && (
                <ErrorCallout>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p>
                      The queue could not refresh. Confirmed changes stay saved.
                      The queue may be out of date.{" "}
                      {errorMessage(refreshState.error, "Try again.")}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="w-full shrink-0 sm:w-auto"
                      onClick={() => void refresh().catch(() => {})}
                    >
                      Retry refresh
                    </Button>
                  </div>
                </ErrorCallout>
              )}
            </div>
            {sheetNotice && (
              <div
                role="status"
                className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4 text-sm sm:flex-row sm:items-center sm:justify-between dark:border-white/10"
              >
                <p className="flex items-start gap-2">
                  <FiAlertTriangle aria-hidden className="mt-0.5 shrink-0" />
                  {sheetNotice}
                </p>
                {canManageSettings && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="w-full shrink-0 sm:w-auto"
                    onClick={() => setDialog("settings")}
                  >
                    Open settings
                  </Button>
                )}
              </div>
            )}

            <div
              className="grid grid-cols-3 gap-3"
              role="group"
              aria-label="Filter by status"
            >
              {STAT_CARDS.map((card) => {
                const Icon = RYD_STATUS_ICONS[card.status];
                return (
                  <MetricLinkCard
                    key={card.status}
                    icon={<Icon aria-hidden />}
                    label={card.label}
                    mobileLabel={card.mobileLabel}
                    tone={RYD_STATUS_TONES[card.status]}
                    value={counts[card.status]}
                    breakdown={breakdowns[card.status]}
                    active={status === card.param}
                    onClick={() => filterByStatus(card.param)}
                  />
                );
              })}
            </div>
            {/* Each card's own sub-views; Cancelled has none. */}
            {status === "pending" && (
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Pending view"
              >
                {(Object.keys(VIEW_LABELS) as RydView[]).map((key) => {
                  const Icon = VIEW_ICONS[key];
                  return (
                    <FilterChip
                      key={key}
                      active={view === key}
                      onClick={() => {
                        setViewParam(key === "queue" ? "" : key);
                        setPage(1);
                      }}
                      className="inline-flex items-center gap-1.5"
                    >
                      <Icon aria-hidden className="h-3 w-3" />
                      {key === "queue" ? "All pending" : VIEW_LABELS[key]}{" "}
                      {key === "follow-up"
                        ? followUp.length
                        : key === "unmatched"
                          ? unmatched.length
                          : counts.pending}
                    </FilterChip>
                  );
                })}
              </div>
            )}
            {producing && (
              <RydFulfillmentFilters
                stage={production}
                counts={stageCounts}
                total={counts.verified}
                onChange={(stage) => {
                  setProductionParam(stage ?? "all");
                  setPage(1);
                }}
              />
            )}

            {view === "unmatched" ? (
              <RydUnmatchedSection
                queue={queue}
                unmatched={unmatched}
                selected={selectedSubmitterKeys}
                setSelected={setSelectedSubmitterKeys}
                refreshing={refreshState.pending}
                refresh={refresh}
                reconcile={reconcile}
                onLinked={setOpenOrderId}
              />
            ) : (
              <RydOrdersSection
                view={view}
                label={VIEW_LABELS[view]}
                queue={queue}
                followUp={followUp}
                status={status}
                production={production}
                sort={rydSortParam(sortParam)}
                cardFilter={rydCardFilter(cardParam)}
                selected={selected}
                setSelected={setSelected}
                refreshing={refreshState.pending}
                refresh={refresh}
                reconcile={reconcile}
                showOlderDone={showOlderDone}
                onProductionChange={setProductionParam}
                onSortChange={setSortParam}
                onCardFilterChange={(value) =>
                  setCardParam(value === "all" ? "" : value)
                }
                onReview={(order) => setOpenOrderId(order.orderId)}
              />
            )}
          </div>
        </ManagementSurface>
      </WorkspacePageShell>

      {openOrder && (
        <RydOrderDialog
          key={openOrder.orderId}
          order={openOrder}
          submissions={queue.submissions}
          claimedKeys={claimedElsewhere(queue.orders, openOrder.orderId)}
          fulfillmentEmail={queue.settings.fulfillmentEmail}
          onApplied={applyChange}
          onClose={() => setOpenOrderId("")}
          onChanged={refresh}
        />
      )}
      {dialog === "upload" && (
        <RydUploadDialog onClose={() => setDialog(null)} onChanged={refresh} />
      )}
      {dialog === "tracking" && (
        <RydTrackingDialog
          onClose={() => setDialog(null)}
          onChanged={refresh}
        />
      )}
      {dialog === "settings" && canManageSettings && (
        <RydSettingsDialog
          queue={queue}
          googleConfigured={googleConfigured}
          onApplied={applyChange}
          onClose={() => setDialog(null)}
          onChanged={refresh}
        />
      )}
    </>
  );
}
