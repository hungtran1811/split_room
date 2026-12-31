import { formatVND } from "../../shared/lib/format";
import type { DailySpendRow } from "../../domain/report/insights";

type DailySpendChartProps = {
  rows: DailySpendRow[];
};

function shortDay(date: string): string {
  const parts = String(date || "").split("-");
  const day = parts.at(-1) || "";
  const month = parts.at(-2) || "";
  if (!day || !month) return "-";
  return `${day}/${month}`;
}

export function DailySpendChart({ rows }: DailySpendChartProps) {
  if (!rows.length) return null;

  const max = Math.max(1, ...rows.map((row) => row.total));

  return (
    <div className="daily-spend-chart" aria-label="Chi tiêu theo ngày">
      <div className="daily-spend-chart__list" role="list">
        {rows.map((row) => {
          const width = Math.max(4, (row.total / max) * 100);
          return (
            <article key={row.date} className="daily-spend-row" role="listitem">
              <div className="daily-spend-row__date">
                <strong>{shortDay(row.date)}</strong>
                <span>Ngày chi</span>
              </div>
              <div className="daily-spend-row__body">
                <div className="daily-spend-row__meta">
                  {row.count} khoản chi
                </div>
                <div className="daily-spend-row__track" aria-hidden="true">
                  <span className="daily-spend-row__fill" style={{ width: `${width}%` }} />
                </div>
              </div>
              <div className="daily-spend-row__amount">{formatVND(row.total)}</div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
