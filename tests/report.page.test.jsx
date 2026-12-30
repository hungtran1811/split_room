import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const context = vi.hoisted(() => ({
  session: null,
  live: null,
  fetchPrevious: vi.fn(),
}));

vi.mock("../src/app/SessionContext", () => ({
  useSession: () => context.session,
}));
vi.mock("../src/hooks/useLiveMonth", () => ({
  useLiveMonth: () => context.live,
}));
vi.mock("../src/hooks/useMemberLabel", () => ({
  useMemberLabel: () => (memberId) => memberId,
}));
vi.mock("../src/services/expense.service", () => ({
  fetchExpensesByPeriod: (...args) => context.fetchPrevious(...args),
}));
vi.mock("../src/shared/ui/MemberAvatar", () => ({
  MemberAvatar: () => null,
}));

import { ReportsPage } from "../src/pages/ReportsPage";

beforeEach(() => {
  context.session = {
    groupId: "P102",
    selectedPeriod: "2026-09",
    memberProfile: { memberId: "member-0" },
  };
  context.live = {
    expenses: [],
    payments: [],
    rent: null,
    expensesReady: true,
    paymentsReady: true,
    rentReady: true,
    errors: { expenses: "", payments: "", rent: "" },
  };
  context.fetchPrevious.mockReset();
  context.fetchPrevious.mockResolvedValue([]);
});

afterEach(cleanup);

describe("ReportsPage", () => {
  it("uses a bounded previous-month query and keeps totals separate from top-row limits", async () => {
    context.live.expenses = Array.from({ length: 11 }, (_, index) => ({
      id: `expense-${index}`,
      date: "2026-09-10",
      amount: 100,
      payerId: `member-${index}`,
      note: `Expense ${index}`,
    }));
    context.fetchPrevious.mockResolvedValue([
      {
        id: "previous-expense",
        date: "2026-08-10",
        amount: 50,
        payerId: "member-0",
      },
    ]);

    render(<ReportsPage />);

    await waitFor(() =>
      expect(context.fetchPrevious).toHaveBeenCalledWith("P102", "2026-08"),
    );

    expect(screen.getAllByText("11 khoản").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/1\.100\s*đ/).length).toBeGreaterThan(0);
    expect(screen.getByText("Ngày có chi")).toBeTruthy();
    expect(screen.getByText("10/9")).toBeTruthy();
    expect(screen.queryByText("Top chi từ đầu đến nay")).toBeNull();
  });

  it("shows a retryable empty state when the previous-month query fails", async () => {
    context.fetchPrevious
      .mockRejectedValueOnce(new Error("Không kết nối được"))
      .mockResolvedValueOnce([]);

    render(<ReportsPage />);

    await screen.findByText("Không so sánh được");
    expect(screen.getByText("Không kết nối được")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    await waitFor(() => expect(context.fetchPrevious).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Chưa có chi tiêu tháng trước")).toBeTruthy();
  });

  it("surfaces live expense errors with retry actions instead of infinite skeletons", () => {
    context.live.errors.expenses = "Không tải được chi tiêu.";

    render(<ReportsPage />);

    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Không tải được chi tiêu.").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "Thử lại" }).length).toBeGreaterThan(0);
  });
});
