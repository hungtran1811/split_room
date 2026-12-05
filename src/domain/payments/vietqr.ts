export const TRANSFER_MESSAGE_MAX_LENGTH = 50;

const BANK_BIN_PATTERN = /^\d{6}$/;
const ACCOUNT_NO_PATTERN = /^[0-9A-Za-z]{4,19}$/;
export const BANK_ACCOUNT_NAME_MAX_LENGTH = 50;

export type BankAccount = {
  bankBin: string;
  bankAccountNo: string;
  bankAccountName?: string;
};

export type VietQrInput = BankAccount & {
  amount?: number;
  message?: string;
};

export function isValidBankBin(value: unknown): boolean {
  return typeof value === "string" && BANK_BIN_PATTERN.test(value);
}

export function isValidAccountNo(value: unknown): boolean {
  return typeof value === "string" && ACCOUNT_NO_PATTERN.test(value);
}

export function normalizeAccountNo(value: unknown): string {
  return String(value ?? "").replace(/[\s.-]/g, "").trim();
}

export function normalizeAccountName(value: unknown): string {
  return stripVietnamese(String(value ?? ""))
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, BANK_ACCOUNT_NAME_MAX_LENGTH);
}

export function readBankAccount(profile: Record<string, unknown> | null | undefined): BankAccount | null {
  if (!profile) return null;
  const bankBin = String(profile.bankBin || "");
  const bankAccountNo = String(profile.bankAccountNo || "");
  if (!isValidBankBin(bankBin) || !isValidAccountNo(bankAccountNo)) return null;
  return {
    bankBin,
    bankAccountNo,
    bankAccountName: String(profile.bankAccountName || ""),
  };
}

export function stripVietnamese(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export function sanitizeTransferMessage(value: unknown): string {
  return stripVietnamese(String(value ?? ""))
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, TRANSFER_MESSAGE_MAX_LENGTH)
    .trim();
}

function tlv(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

export function crc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let index = 0; index < input.length; index += 1) {
    crc ^= input.charCodeAt(index) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Builds a NAPAS VietQR (EMVCo) payload for a bank-account transfer.
 */
export function buildVietQrPayload({
  bankBin,
  bankAccountNo,
  amount,
  message,
}: VietQrInput): string {
  if (!isValidBankBin(bankBin)) {
    throw new Error("Mã ngân hàng không hợp lệ.");
  }
  if (!isValidAccountNo(bankAccountNo)) {
    throw new Error("Số tài khoản không hợp lệ.");
  }

  const wholeAmount = Math.round(Number(amount || 0));
  const hasAmount = Number.isFinite(wholeAmount) && wholeAmount > 0;
  const note = sanitizeTransferMessage(message);

  const merchantAccount =
    tlv("00", "A000000727") +
    tlv("01", tlv("00", bankBin) + tlv("01", bankAccountNo)) +
    tlv("02", "QRIBFTTA");

  let payload =
    tlv("00", "01") +
    tlv("01", hasAmount ? "12" : "11") +
    tlv("38", merchantAccount) +
    tlv("53", "704");

  if (hasAmount) payload += tlv("54", String(wholeAmount));
  payload += tlv("58", "VN");
  if (note) payload += tlv("62", tlv("08", note));

  payload += "6304";
  return payload + crc16Ccitt(payload);
}

export function buildTransferMessage(period: string, fromName: string, toName: string): string {
  return sanitizeTransferMessage(`SplitRoom ${period} ${fromName} tra ${toName}`);
}
