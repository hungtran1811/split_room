import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const context = vi.hoisted(() => ({ session: null, toast: vi.fn(), updateBank: vi.fn() }));

vi.mock("../src/app/SessionContext", () => ({
  useSession: () => context.session,
}));
vi.mock("../src/shared/ui/Toast", () => ({
  useToast: () => ({ showToast: context.toast }),
}));
vi.mock("../src/services/member.service", () => ({
  updateOwnBankAccount: (...args) => context.updateBank(...args),
}));
vi.mock("../src/shared/ui/BottomSheet", () => ({
  BottomSheet: ({ open, title, children, footer }) =>
    open ? (
      <section role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
        {footer}
      </section>
    ) : null,
}));
vi.mock("qrcode", () => ({
  toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,qr"),
}));

import { BankAccountSheet } from "../src/shared/ui/BankAccountSheet";
import { VietQrSheet } from "../src/features/payments/VietQrSheet";

beforeEach(() => {
  context.session = {
    groupId: "P102",
    user: { uid: "uid-a" },
    memberProfile: null,
    members: [],
  };
  context.toast.mockReset();
  context.updateBank.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
});

afterEach(() => cleanup());

describe("BankAccountSheet", () => {
  it("saves a normalized bank account through the member service", async () => {
    render(<BankAccountSheet open onClose={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Ngân hàng"), { target: { value: "970436" } });
    fireEvent.change(screen.getByLabelText("Số tài khoản"), { target: { value: " 0123 456-789 " } });
    fireEvent.change(screen.getByLabelText("Tên chủ tài khoản"), { target: { value: "Trần Văn Hưng" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu tài khoản" }));

    await waitFor(() => {
      expect(context.updateBank).toHaveBeenCalledWith("P102", "uid-a", {
        bankBin: "970436",
        bankAccountNo: " 0123 456-789 ",
        bankAccountName: "Trần Văn Hưng",
      });
    });
  });

  it("shows a service validation error and supports clearing an existing account", async () => {
    context.session.memberProfile = {
      bankBin: "970436",
      bankAccountNo: "0123456789",
      bankAccountName: "TRAN VAN HUNG",
    };
    context.updateBank.mockRejectedValueOnce(new Error("Vui lòng chọn ngân hàng."));
    const onClose = vi.fn();
    render(<BankAccountSheet open onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: "Lưu tài khoản" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Vui lòng chọn ngân hàng.");

    fireEvent.click(screen.getByRole("button", { name: "Xoá" }));
    await waitFor(() => expect(context.updateBank).toHaveBeenLastCalledWith("P102", "uid-a", null));
  });
});

describe("VietQrSheet", () => {
  it("explains when the receiver has no bank account", () => {
    render(
      <VietQrSheet
        target={{ fromId: "member-a", toId: "member-b", amount: 120000, period: "2026-12" }}
        labelOf={(id) => (id === "member-b" ? "Thành viên B" : "Thành viên A")}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText(/chưa cài tài khoản nhận tiền/)).toBeTruthy();
    expect(screen.getByText((text) => text.includes("120.000") && text.includes("đ"))).toBeTruthy();
  });

  it("renders the QR and copies account details", async () => {
    context.session.members = [
      {
        memberId: "member-b",
        bankBin: "970436",
        bankAccountNo: "0123456789",
        bankAccountName: "TRAN VAN B",
      },
    ];
    render(
      <VietQrSheet
        target={{ fromId: "member-a", toId: "member-b", amount: 120000, period: "2026-12" }}
        labelOf={(id) => (id === "member-b" ? "Thành viên B" : "Thành viên A")}
        onClose={vi.fn()}
      />,
    );

    expect(await screen.findByAltText(/Mã VietQR chuyển/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "0123456789" }));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith("0123456789"));
    expect(context.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: "success" }));
  });

  it("offers a clear completion action after showing the QR", async () => {
    context.session.members = [
      {
        memberId: "member-b",
        bankBin: "970436",
        bankAccountNo: "0123456789",
        bankAccountName: "TRAN VAN B",
      },
    ];
    const onConfirm = vi.fn();
    render(
      <VietQrSheet
        target={{ fromId: "member-a", toId: "member-b", amount: 120000, period: "2026-12" }}
        labelOf={(id) => (id === "member-b" ? "Thành viên B" : "Thành viên A")}
        onClose={vi.fn()}
        canConfirm
        onConfirm={onConfirm}
      />,
    );

    expect(await screen.findByAltText(/Mã VietQR chuyển/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Đã chuyển xong" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
