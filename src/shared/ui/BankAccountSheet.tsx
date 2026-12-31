import { useEffect, useState } from "react";
import { BANKS, bankByBin } from "../../config/banks";
import {
  BANK_ACCOUNT_NAME_MAX_LENGTH,
  readBankAccount,
} from "../../domain/payments/vietqr";
import { updateOwnBankAccount } from "../../services/member.service";
import { useSession } from "../../app/SessionContext";
import { useToast } from "./Toast";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import { BankLogo } from "./BankLogo";

type BankAccountSheetProps = {
  open: boolean;
  onClose: () => void;
};

export function BankAccountSheet({ open, onClose }: BankAccountSheetProps) {
  const session = useSession();
  const { showToast } = useToast();
  const [bankBin, setBankBin] = useState("");
  const [accountNo, setAccountNo] = useState("");
  const [accountName, setAccountName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const current = readBankAccount(session.memberProfile);
  const selectedBank = bankByBin(bankBin);

  useEffect(() => {
    if (!open) return;
    const saved = readBankAccount(session.memberProfile);
    setBankBin(saved?.bankBin || "");
    setAccountNo(saved?.bankAccountNo || "");
    setAccountName(saved?.bankAccountName || "");
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function save(clear: boolean) {
    if (!session.groupId || !session.user?.uid) return;
    setSaving(true);
    setError("");
    try {
      await updateOwnBankAccount(
        session.groupId,
        session.user.uid,
        clear ? null : { bankBin, bankAccountNo: accountNo, bankAccountName: accountName },
      );
      showToast({
        title: clear ? "Đã xoá" : "Đã lưu",
        message: clear
          ? "Đã xoá tài khoản nhận tiền."
          : "Mọi người có thể quét QR để chuyển tiền cho bạn.",
        variant: "success",
      });
      onClose();
    } catch (saveError) {
      setError((saveError as { message?: string })?.message || "Không lưu được tài khoản.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        if (!saving) onClose();
      }}
      title="Tài khoản nhận tiền"
      footer={
        <div className="btn-row">
          <Button variant="primary" onClick={() => void save(false)} disabled={saving}>
            {saving ? "Đang lưu..." : "Lưu tài khoản"}
          </Button>
          {current ? (
            <Button variant="danger" onClick={() => void save(true)} disabled={saving}>
              Xoá
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
        </div>
      }
    >
      <div className="form-grid">
        <p className="form-hint">
          Thành viên trong nhóm sẽ thấy tài khoản này và dùng mã QR VietQR để chuyển tiền cho bạn.
        </p>
        <div className="form-field">
          <label className="form-label" htmlFor="bankBin">
            Ngân hàng
          </label>
          <select
            id="bankBin"
            className="form-select"
            value={bankBin}
            disabled={saving}
            aria-invalid={Boolean(error)}
            onChange={(event) => setBankBin(event.target.value)}
          >
            <option value="">Chọn ngân hàng</option>
            {BANKS.map((bank) => (
              <option key={bank.bin} value={bank.bin}>
                {bank.shortName} — {bank.name}
              </option>
            ))}
          </select>
          {selectedBank ? (
            <div className="bank-account-preview">
              <BankLogo bank={selectedBank} size="md" />
              <div>
                <strong>{selectedBank.shortName}</strong>
                <span>{selectedBank.name}</span>
              </div>
            </div>
          ) : null}
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="bankAccountNo">
            Số tài khoản
          </label>
          <input
            id="bankAccountNo"
            className="form-input"
            inputMode="text"
            autoComplete="off"
            value={accountNo}
            disabled={saving}
            aria-invalid={Boolean(error)}
            onChange={(event) => setAccountNo(event.target.value)}
          />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="bankAccountName">
            Tên chủ tài khoản
          </label>
          <input
            id="bankAccountName"
            className="form-input"
            autoComplete="off"
            maxLength={BANK_ACCOUNT_NAME_MAX_LENGTH}
            placeholder="NGUYEN VAN A"
            value={accountName}
            disabled={saving}
            onChange={(event) => setAccountName(event.target.value)}
          />
        </div>
        {error ? (
          <div className="form-error" role="alert">
            {error}
          </div>
        ) : null}
      </div>
    </BottomSheet>
  );
}
