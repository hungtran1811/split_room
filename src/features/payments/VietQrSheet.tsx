import { useEffect, useMemo, useState } from "react";
import { bankByBin } from "../../config/banks";
import { nameOf } from "../../config/roster";
import {
  buildTransferMessage,
  buildVietQrPayload,
  readBankAccount,
} from "../../domain/payments/vietqr";
import { formatVND } from "../../shared/lib/format";
import { BottomSheet } from "../../shared/ui/BottomSheet";
import { Button } from "../../shared/ui/Button";
import { useToast } from "../../shared/ui/Toast";
import { useSession } from "../../app/SessionContext";
import { BankLogo } from "../../shared/ui/BankLogo";

export type VietQrTarget = {
  fromId: string;
  toId: string;
  amount: number;
  period: string;
};

type VietQrSheetProps = {
  target: VietQrTarget | null;
  labelOf: (memberId: string) => string;
  onClose: () => void;
  canConfirm?: boolean;
  onConfirm?: () => void;
};

export function VietQrSheet({ target, labelOf, onClose, canConfirm = false, onConfirm }: VietQrSheetProps) {
  const session = useSession();
  const { showToast } = useToast();
  const [qrSrc, setQrSrc] = useState("");
  const [qrError, setQrError] = useState("");

  const receiver = useMemo(
    () => session.members.find((member) => member.memberId === target?.toId) || null,
    [session.members, target?.toId],
  );
  const account = readBankAccount(receiver);
  const bank = bankByBin(account?.bankBin);
  const amount = Math.max(0, Math.round(target?.amount || 0));
  const message = target
    ? buildTransferMessage(target.period, nameOf(target.fromId), nameOf(target.toId))
    : "";

  const payload = useMemo(() => {
    if (!account) return "";
    try {
      return buildVietQrPayload({ ...account, amount, message });
    } catch {
      return "";
    }
  }, [account?.bankBin, account?.bankAccountNo, amount, message]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    setQrSrc("");
    setQrError("");
    if (!payload) return;
    import("qrcode")
      .then((QRCode) =>
        QRCode.toDataURL(payload, { errorCorrectionLevel: "M", margin: 1, width: 320 }),
      )
      .then((src) => {
        if (!cancelled) setQrSrc(src);
      })
      .catch(() => {
        if (!cancelled) {
          setQrSrc("");
          setQrError("Không tạo được mã QR. Bạn vẫn có thể sao chép thông tin chuyển khoản bên dưới.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [payload]);

  async function copy(value: string, label: string) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard-unavailable");
      await navigator.clipboard.writeText(value);
      showToast({ title: "Đã sao chép", message: label, variant: "success" });
    } catch {
      showToast({ title: "Không sao chép được", message: value, variant: "danger" });
    }
  }

  const toLabel = target ? labelOf(target.toId) : "";

  return (
    <BottomSheet open={Boolean(target)} onClose={onClose} title={`Chuyển cho ${toLabel}`}>
      {!target ? null : !account ? (
        <div className="vietqr vietqr--empty">
          <p className="form-hint">
            {toLabel} chưa cài tài khoản nhận tiền. Nhắc {toLabel} vào menu tài khoản → “Tài khoản
            nhận tiền” để bật QR.
          </p>
          <div className="vietqr__amount">{formatVND(amount)}</div>
          {canConfirm && onConfirm ? (
            <div className="btn-row">
              <Button variant="primary" onClick={onConfirm}>
                Đã chuyển xong
              </Button>
              <Button variant="ghost" onClick={onClose}>
                Đóng
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="vietqr">
          <div className="vietqr__code">
            {qrSrc ? (
              <img src={qrSrc} alt={`Mã VietQR chuyển ${formatVND(amount)} cho ${toLabel}`} />
            ) : (
              <div className="vietqr__placeholder" role="status" aria-label="Đang tạo mã QR" />
            )}
          </div>
          {qrError ? <p className="form-error vietqr__error">{qrError}</p> : null}
          <p className="form-hint vietqr__hint">
            Mở app ngân hàng và quét mã. Số tiền và nội dung đã được điền sẵn.
          </p>
          <dl className="vietqr__details">
            <div className="vietqr__bank">
              <BankLogo bank={bank} size="md" />
              <div>
                <strong>{bank?.shortName || account.bankBin}</strong>
                <span>{bank?.name || "Ngân hàng nhận tiền"}</span>
              </div>
            </div>
            <div className="vietqr__row">
              <dt>Số tiền</dt>
              <dd className="vietqr__amount">{formatVND(amount)}</dd>
            </div>
            <div className="vietqr__row">
              <dt>Ngân hàng</dt>
              <dd>{bank?.shortName || account.bankBin}</dd>
            </div>
            <div className="vietqr__row">
              <dt>Số tài khoản</dt>
              <dd>
                <button
                  type="button"
                  className="vietqr__copy"
                  onClick={() => void copy(account.bankAccountNo, "Số tài khoản")}
                >
                  {account.bankAccountNo}
                </button>
              </dd>
            </div>
            {account.bankAccountName ? (
              <div className="vietqr__row">
                <dt>Chủ tài khoản</dt>
                <dd>{account.bankAccountName}</dd>
              </div>
            ) : null}
            <div className="vietqr__row">
              <dt>Nội dung</dt>
              <dd>
                <button
                  type="button"
                  className="vietqr__copy"
                  onClick={() => void copy(message, "Nội dung chuyển khoản")}
                >
                  {message}
                </button>
              </dd>
            </div>
          </dl>
          <div className="btn-row">
            {canConfirm && onConfirm ? (
              <Button variant="primary" onClick={onConfirm}>
                Đã chuyển xong
              </Button>
            ) : null}
            <Button variant="ghost" onClick={onClose}>
              Đóng
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
