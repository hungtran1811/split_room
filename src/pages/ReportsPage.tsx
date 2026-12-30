import { useEffect, useMemo, useState } from "react";
import { formatVND } from "../shared/lib/format";
import { EmptyState } from "../shared/ui/EmptyState";
import { MetricGrid } from "../shared/ui/MetricTile";
import { MoneyRow } from "../shared/ui/MoneyRow";
import { OverviewSection } from "../shared/ui/OverviewSection";
import { PageHeader } from "../shared/ui/PageHeader";
import { PageLoadingSkeleton, SkeletonList } from "../shared/ui/Skeleton";
import { Button } from "../shared/ui/Button";
import { useSession } from "../app/SessionContext";
import { useLiveMonth } from "../hooks/useLiveMonth";
import { useMemberLabel } from "../hooks/useMemberLabel";
import { shiftPeriod } from "../core/period";
import {
  buildDailySpend,
  buildLargestExpenses,
  buildMonthCompare,
  buildRentCollectionInsight,
  sumExpenseAmounts,
} from "../domain/report/insights";
import { buildTopPayers } from "../domain/report/top-payers";
import { DailySpendChart } from "../features/reports/DailySpendChart";
import { MonthCompareCards } from "../features/reports/MonthCompareCards";
import { RentCollectionCard } from "../features/reports/RentCollectionCard";
import { TopPayerCharts } from "../features/reports/TopPayerCharts";
import { fetchExpensesByPeriod } from "../services/expense.service";
import type { ExpenseDoc } from "../types/models";

function formatPeriodLabel(period: string): string {
  const [year, month] = String(period || "").split("-");
  if (!year || !month) return period || "-";
  return `Tháng ${Number(month)}/${year}`;
}

function ReportErrorState({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert">
      <EmptyState
        title={title}
        description={message}
        action={
          <Button variant="ghost" onClick={onRetry}>
            Thử lại
          </Button>
        }
      />
    </div>
  );
}

export function ReportsPage() {
  const session = useSession();
  const labelOf = useMemberLabel();
  const [liveRetryToken, setLiveRetryToken] = useState(0);
  const live = useLiveMonth(
    "reports",
    session.groupId,
    session.selectedPeriod,
    liveRetryToken,
  );
  const previousPeriod = shiftPeriod(session.selectedPeriod, -1);

  const [previousExpenses, setPreviousExpenses] = useState<ExpenseDoc[]>([]);
  const [previousLoading, setPreviousLoading] = useState(true);
  const [previousError, setPreviousError] = useState("");
  const [previousRequest, setPreviousRequest] = useState(0);

  const myMemberId = session.memberProfile?.memberId || "";

  const monthExpenses = live.expenses as ExpenseDoc[];
  const monthReady = live.expensesReady;
  const rentReady = live.rentReady;
  const monthError = live.errors?.expenses || "";
  const rentError = live.errors?.rent || "";

  useEffect(() => {
    if (!session.groupId) {
      setPreviousExpenses([]);
      setPreviousLoading(false);
      setPreviousError("");
      return;
    }

    let cancelled = false;
    setPreviousLoading(true);
    setPreviousError("");
    setPreviousExpenses([]);

    void fetchExpensesByPeriod(session.groupId, previousPeriod)
      .then((items) => {
        if (cancelled) return;
        setPreviousExpenses(items as ExpenseDoc[]);
      })
      .catch((error) => {
        if (cancelled) return;
        setPreviousError(
          (error as { message?: string })?.message ||
            "Không tải được dữ liệu tháng trước.",
        );
      })
      .finally(() => {
        if (!cancelled) setPreviousLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [session.groupId, previousPeriod, previousRequest]);

  const monthTop = useMemo(
    () => buildTopPayers(monthExpenses, { limit: 10 }),
    [monthExpenses],
  );
  const dailySpend = useMemo(
    () => buildDailySpend(monthExpenses, session.selectedPeriod),
    [monthExpenses, session.selectedPeriod],
  );
  const largestExpenses = useMemo(
    () => buildLargestExpenses(monthExpenses, { limit: 5 }),
    [monthExpenses],
  );
  const monthCompare = useMemo(
    () =>
      buildMonthCompare(
        monthExpenses,
        previousExpenses,
        session.selectedPeriod,
        previousPeriod,
      ),
    [monthExpenses, previousExpenses, session.selectedPeriod, previousPeriod],
  );
  const rentInsight = useMemo(
    () => buildRentCollectionInsight(live.rent as Record<string, unknown> | null),
    [live.rent],
  );

  const monthTotal = sumExpenseAmounts(monthExpenses);

  const deltaTone =
    monthCompare.deltaTotal > 0
      ? "danger"
      : monthCompare.deltaTotal < 0
        ? "positive"
        : "neutral";
  const deltaHint =
    previousLoading
      ? "…"
      : previousError
        ? "Không tải được"
        : monthCompare.deltaPct === null
          ? "—"
          : `${monthCompare.deltaTotal > 0 ? "+" : ""}${monthCompare.deltaPct}%`;

  function retryPreviousExpenses() {
    setPreviousRequest((current) => current + 1);
  }

  function retryLiveMonth() {
    setLiveRetryToken((current) => current + 1);
  }

  return (
    <div className="reports-page">
      <PageHeader title="Báo cáo" />

      {monthError ? (
        <ReportErrorState
          title="Không tải được báo cáo tháng"
          message={monthError}
          onRetry={retryLiveMonth}
        />
      ) : !monthReady ? (
        <PageLoadingSkeleton stats={3} rows={0} />
      ) : (
        <MetricGrid
          columns={3}
          tiles={[
            {
              key: "total",
              label: "Tổng chi tháng",
              value: formatVND(monthTotal),
              hint: `${monthExpenses.length} khoản`,
            },
            {
              key: "prev",
              label: "Tháng trước",
              value: previousLoading || previousError ? "—" : formatVND(monthCompare.previousTotal),
              hint: previousLoading
                ? "…"
                : previousError
                  ? "Không tải được"
                  : `${monthCompare.previousCount} khoản`,
            },
            {
              key: "delta",
              label: "Chênh lệch",
              value: previousLoading
                ? "…"
                : previousError
                  ? "—"
                  : `${monthCompare.deltaTotal > 0 ? "+" : ""}${formatVND(monthCompare.deltaTotal)}`,
              hint: deltaHint,
              tone: deltaTone,
            },
          ]}
        />
      )}

      <OverviewSection title="Chi theo ngày">
        {monthError ? (
          <ReportErrorState
            title="Không tải được chi tiêu tháng này"
            message={monthError}
            onRetry={retryLiveMonth}
          />
        ) : !monthReady ? (
          <SkeletonList count={3} />
        ) : !dailySpend.length ? (
          <EmptyState
            title="Chưa có chi tiêu theo ngày"
            description="Thêm khoản chi để xem xu hướng trong tháng."
          />
        ) : (
          <DailySpendChart rows={dailySpend} />
        )}
      </OverviewSection>

      <OverviewSection title="Top khoản chi lớn nhất">
        {monthError ? (
          <ReportErrorState
            title="Không tải được chi tiêu tháng này"
            message={monthError}
            onRetry={retryLiveMonth}
          />
        ) : !monthReady ? (
          <SkeletonList count={3} />
        ) : !largestExpenses.length ? (
          <EmptyState
            title="Chưa có khoản chi"
            description="Các khoản lớn nhất trong tháng sẽ hiện ở đây."
          />
        ) : (
          <div className="money-row-list">
            {largestExpenses.map((item) => (
              <MoneyRow
                key={item.id}
                memberId={item.payerId}
                avatarLabel={labelOf(item.payerId)}
                title={item.note || "Khoản chi"}
                subtitle={`${item.date} · ${labelOf(item.payerId)} trả`}
                amount={formatVND(item.amount)}
              />
            ))}
          </div>
        )}
      </OverviewSection>

      <OverviewSection title="So với tháng trước">
        {!monthReady || previousLoading ? (
          <SkeletonList count={2} />
        ) : previousError ? (
          <EmptyState
            title="Không so sánh được"
            description={previousError}
            action={
              <Button variant="ghost" onClick={retryPreviousExpenses}>
                Thử lại
              </Button>
            }
          />
        ) : !previousExpenses.length ? (
          <EmptyState
            title="Chưa có chi tiêu tháng trước"
            description="Khi có dữ liệu, phần so sánh sẽ hiện ở đây."
          />
        ) : (
          <MonthCompareCards compare={monthCompare} />
        )}
      </OverviewSection>

      <OverviewSection title="Tiền nhà tháng này">
        {rentError ? (
          <ReportErrorState
            title="Không tải được tiền nhà"
            message={rentError}
            onRetry={retryLiveMonth}
          />
        ) : !rentReady ? (
          <SkeletonList count={3} />
        ) : (
          <RentCollectionCard insight={rentInsight} myMemberId={myMemberId} />
        )}
      </OverviewSection>

      <OverviewSection title={`Top chi ${formatPeriodLabel(session.selectedPeriod)}`}>
        {monthError ? (
          <ReportErrorState
            title="Không tải được chi tiêu tháng này"
            message={monthError}
            onRetry={retryLiveMonth}
          />
        ) : !monthReady ? (
          <SkeletonList count={4} />
        ) : !monthTop.length ? (
          <EmptyState
            title="Chưa có chi tiêu tháng này"
            description="Thêm khoản chi để xem ai đã trả nhiều nhất."
          />
        ) : (
          <TopPayerCharts rows={monthTop} total={monthTotal} myMemberId={myMemberId} />
        )}
      </OverviewSection>

    </div>
  );
}
