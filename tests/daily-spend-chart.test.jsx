import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DailySpendChart } from "../src/features/reports/DailySpendChart";

describe("DailySpendChart", () => {
  it("shows each spending day as a readable row with date, count, and amount", () => {
    render(
      <DailySpendChart
        rows={[
          { date: "2026-09-03", total: 120000, count: 2 },
          { date: "2026-09-12", total: 450000, count: 1 },
        ]}
      />,
    );

    expect(screen.getByLabelText("Chi tiêu theo ngày")).toBeTruthy();
    expect(screen.getByText("03/09")).toBeTruthy();
    expect(screen.getByText("12/09")).toBeTruthy();
    expect(screen.getByText("2 khoản chi")).toBeTruthy();
    expect(screen.getByText("1 khoản chi")).toBeTruthy();
    expect(screen.getByText(/120\.000\s*đ/)).toBeTruthy();
    expect(screen.getByText(/450\.000\s*đ/)).toBeTruthy();
  });
});
