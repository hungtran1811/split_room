import { formatVND } from "../../shared/lib/format";
import type { DailySpendRow } from "../../domain/report/insights";

type DailySpendChartProps = {
  rows: DailySpendRow[];
};

function shortDay(date: string): string {
  const [year, month, day] = String(date || "").split("-");
  if (!year || !month || !day) return "-";
  return `${Number(day)}/${Number(month)}`;
}

export function DailySpendChart({ rows }: DailySpendChartProps) {
  if (!rows.length) return null;

  const max = Math.max(1, ...rows.map((row) => row.total));
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const average = Math.round(total / rows.length);

  return (
    <div className="daily-spend-chart" aria-label="Chi tiêu theo ngày">
      <div className="daily-spend-chart__summary">
        <div>
          <span>Ngày có chi</span>
          <strong>{rows.length}</strong>
        </div>
        <div>
          <span>Trung bình/ngày</span>
          <strong>{formatVND(average)}</strong>
        </div>
      </div>
      <div className="daily-spend-chart__list" role="list">
        {rows.map((row) => {
          const width = Math.max(4, (row.total / max) * 100);
          return (
            <div key={row.date} className="daily-spend-chart__row" role="listitem">
              <div className="daily-spend-chart__date">
                <strong>{shortDay(row.date)}</strong>
                <span>{row.count} khoản</span>
              </div>
              <div className="daily-spend-chart__track" aria-hidden="true">
                <span className="daily-spend-chart__fill" style={{ width: `${width}%` }} />
              </div>
              <strong className="daily-spend-chart__amount">{formatVND(row.total)}</strong>
            </div>
          );
        })}
      </div>
    </div>
  );
}
