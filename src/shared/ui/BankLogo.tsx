import { bankBrandOf, bankByBin, type BankOption } from "../../config/banks";

type BankLogoProps = {
  bank?: BankOption | null;
  bankBin?: string | null;
  size?: "sm" | "md" | "lg";
  decorative?: boolean;
};

export function BankLogo({ bank, bankBin, size = "md", decorative = true }: BankLogoProps) {
  const resolved = bank || bankByBin(bankBin);
  const brand = bankBrandOf(resolved);
  const label = resolved?.shortName || brand.mark;

  return (
    <span
      className={`bank-logo bank-logo--${size}`}
      style={{ backgroundColor: brand.background, color: brand.foreground }}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? "true" : undefined}
    >
      {brand.mark}
    </span>
  );
}
