import { describe, expect, it } from "vitest";
import {
  buildTransferMessage,
  buildVietQrPayload,
  crc16Ccitt,
  normalizeAccountName,
  normalizeAccountNo,
  readBankAccount,
  sanitizeTransferMessage,
} from "../src/domain/payments/vietqr";

describe("vietqr", () => {
  it("computes CRC-16/CCITT-FALSE", () => {
    expect(crc16Ccitt("123456789")).toBe("29B1");
  });

  it("builds a dynamic VietQR payload with amount and message", () => {
    const payload = buildVietQrPayload({
      bankBin: "970436",
      bankAccountNo: "0123456789",
      amount: 150000,
      message: "SplitRoom 2026-12 Thảo trả Hưng",
    });

    const body =
      "000201010212" +
      "38540010A00000072701240006970436011001234567890208QRIBFTTA" +
      "5303704" +
      "5406150000" +
      "5802VN" +
      "62350831SplitRoom 2026 12 Thao tra Hung" +
      "6304";

    expect(payload).toBe(body + crc16Ccitt(body));
  });

  it("builds a static payload when amount is missing", () => {
    const payload = buildVietQrPayload({ bankBin: "970422", bankAccountNo: "MB1234" });
    expect(payload.startsWith("000201010211")).toBe(true);
    expect(payload).not.toContain("5406");
    expect(payload).not.toContain("6208");
    expect(payload).toMatch(/6304[0-9A-F]{4}$/);
  });

  it("rejects invalid bank data", () => {
    expect(() => buildVietQrPayload({ bankBin: "97", bankAccountNo: "0123456789" })).toThrow();
    expect(() => buildVietQrPayload({ bankBin: "970436", bankAccountNo: "12" })).toThrow();
  });

  it("sanitizes transfer messages and account fields", () => {
    expect(sanitizeTransferMessage("  Đặng   Thùy-trả!! ")).toBe("Dang Thuy tra");
    expect(sanitizeTransferMessage("x".repeat(80))).toHaveLength(50);
    expect(buildTransferMessage("2026-12", "Thảo", "Hưng")).toBe("SplitRoom 2026 12 Thao tra Hung");
    expect(normalizeAccountNo(" 0123 456-789 ")).toBe("0123456789");
    expect(normalizeAccountName("Trần Văn Hưng")).toBe("TRAN VAN HUNG");
  });

  it("reads a bank account only when bin and account number are valid", () => {
    expect(readBankAccount({ bankBin: "970436", bankAccountNo: "0123456789" })).toEqual({
      bankBin: "970436",
      bankAccountNo: "0123456789",
      bankAccountName: "",
    });
    expect(readBankAccount({ bankBin: "970436" })).toBeNull();
    expect(readBankAccount(null)).toBeNull();
  });
});
