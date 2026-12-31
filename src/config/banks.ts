export type BankOption = {
  bin: string;
  shortName: string;
  name: string;
};

export type BankBrand = {
  mark: string;
  background: string;
  foreground: string;
};

export const BANKS: readonly BankOption[] = [
  { bin: "970436", shortName: "Vietcombank", name: "Ngân hàng TMCP Ngoại thương Việt Nam" },
  { bin: "970415", shortName: "VietinBank", name: "Ngân hàng TMCP Công thương Việt Nam" },
  { bin: "970418", shortName: "BIDV", name: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam" },
  { bin: "970405", shortName: "Agribank", name: "Ngân hàng Nông nghiệp và Phát triển Nông thôn" },
  { bin: "970422", shortName: "MB", name: "Ngân hàng TMCP Quân đội" },
  { bin: "970407", shortName: "Techcombank", name: "Ngân hàng TMCP Kỹ thương Việt Nam" },
  { bin: "970416", shortName: "ACB", name: "Ngân hàng TMCP Á Châu" },
  { bin: "970432", shortName: "VPBank", name: "Ngân hàng TMCP Việt Nam Thịnh Vượng" },
  { bin: "970423", shortName: "TPBank", name: "Ngân hàng TMCP Tiên Phong" },
  { bin: "970403", shortName: "Sacombank", name: "Ngân hàng TMCP Sài Gòn Thương Tín" },
  { bin: "970437", shortName: "HDBank", name: "Ngân hàng TMCP Phát triển TP.HCM" },
  { bin: "970441", shortName: "VIB", name: "Ngân hàng TMCP Quốc tế Việt Nam" },
  { bin: "970443", shortName: "SHB", name: "Ngân hàng TMCP Sài Gòn - Hà Nội" },
  { bin: "970426", shortName: "MSB", name: "Ngân hàng TMCP Hàng Hải" },
  { bin: "970448", shortName: "OCB", name: "Ngân hàng TMCP Phương Đông" },
  { bin: "970440", shortName: "SeABank", name: "Ngân hàng TMCP Đông Nam Á" },
  { bin: "970431", shortName: "Eximbank", name: "Ngân hàng TMCP Xuất Nhập khẩu Việt Nam" },
  { bin: "970449", shortName: "LPBank", name: "Ngân hàng TMCP Lộc Phát Việt Nam" },
  { bin: "970428", shortName: "Nam A Bank", name: "Ngân hàng TMCP Nam Á" },
  { bin: "546034", shortName: "CAKE", name: "Ngân hàng số CAKE by VPBank" },
  { bin: "546035", shortName: "Ubank", name: "Ngân hàng số Ubank by VPBank" },
  { bin: "963388", shortName: "Timo", name: "Ngân hàng số Timo by Bản Việt" },
];

const BANK_BRANDS: Record<string, BankBrand> = {
  Vietcombank: { mark: "VCB", background: "#087f46", foreground: "#ffffff" },
  VietinBank: { mark: "CTG", background: "#0a5ca8", foreground: "#ffffff" },
  BIDV: { mark: "BIDV", background: "#0b4ea2", foreground: "#ffffff" },
  Agribank: { mark: "AGR", background: "#b51e2a", foreground: "#ffffff" },
  MB: { mark: "MB", background: "#1672c4", foreground: "#ffffff" },
  Techcombank: { mark: "TCB", background: "#e52b2e", foreground: "#ffffff" },
  ACB: { mark: "ACB", background: "#1976d2", foreground: "#ffffff" },
  VPBank: { mark: "VP", background: "#0b9d5c", foreground: "#ffffff" },
  TPBank: { mark: "TP", background: "#6f2dbd", foreground: "#ffffff" },
  Sacombank: { mark: "STB", background: "#1556a8", foreground: "#ffffff" },
  HDBank: { mark: "HDB", background: "#f3a600", foreground: "#111827" },
  VIB: { mark: "VIB", background: "#f04a23", foreground: "#ffffff" },
  SHB: { mark: "SHB", background: "#0d7d47", foreground: "#ffffff" },
  MSB: { mark: "MSB", background: "#e21b2d", foreground: "#ffffff" },
  OCB: { mark: "OCB", background: "#0b8b8c", foreground: "#ffffff" },
  SeABank: { mark: "SEA", background: "#ef7d00", foreground: "#ffffff" },
  Eximbank: { mark: "EIB", background: "#0b5aa7", foreground: "#ffffff" },
  LPBank: { mark: "LPB", background: "#f2c300", foreground: "#111827" },
  "Nam A Bank": { mark: "NAB", background: "#d71920", foreground: "#ffffff" },
  CAKE: { mark: "CAKE", background: "#ff6b35", foreground: "#ffffff" },
  Ubank: { mark: "UB", background: "#5b21b6", foreground: "#ffffff" },
  Timo: { mark: "TIMO", background: "#e83e8c", foreground: "#ffffff" },
};

export function bankByBin(bin: string | null | undefined): BankOption | null {
  return BANKS.find((bank) => bank.bin === bin) || null;
}

export function bankBrandOf(bank: BankOption | string | null | undefined): BankBrand {
  const shortName = typeof bank === "string" ? bankByBin(bank)?.shortName : bank?.shortName;
  return BANK_BRANDS[shortName || ""] || {
    mark: shortName?.slice(0, 3).toUpperCase() || "BANK",
    background: "#475569",
    foreground: "#ffffff",
  };
}
