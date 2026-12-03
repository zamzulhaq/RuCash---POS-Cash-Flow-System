import { CheckCircle2, WifiOff } from 'lucide-react'
import { formatRupiah } from '../../lib/format'

export default function TransactionSuccessModal({
  transaction,
  onStartNewTransaction,
}) {
  if (!transaction) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-success-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-text-main/45 p-5 backdrop-blur-[2px]"
    >
      <div className="shadow-float flex w-full max-w-sm flex-col items-center gap-4 rounded-[24px] bg-surface p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-on-primary">
          <CheckCircle2 className="h-9 w-9" />
        </div>

        <div className="flex flex-col items-center gap-1">
          <h2
            id="tx-success-title"
            className="text-[22px] leading-[28px] font-bold text-text-main"
          >
            Transaksi Berhasil
          </h2>

          {transaction.queuedOffline && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800">
              <WifiOff className="h-3.5 w-3.5" />
              <span>Tersimpan lokal • sinkron saat online</span>
            </span>
          )}
        </div>

        <div className="flex w-full flex-col gap-1 rounded-[24px] bg-success-surface p-4 text-on-success-surface">
          <span className="text-[12px] font-semibold">Uang Kembalian</span>
          <span className="text-[30px] leading-tight font-extrabold tabular-nums">
            {formatRupiah(transaction.changeAmount)}
          </span>
        </div>

        <div className="flex w-full flex-col gap-1 rounded-[16px] bg-bg-app px-4 py-3 text-[12px] font-medium">
          <div className="flex justify-between text-text-muted">
            <span>Total Belanja</span>
            <span className="font-bold text-text-main tabular-nums">
              {formatRupiah(transaction.totalAmount)}
            </span>
          </div>
          <div className="flex justify-between text-text-muted">
            <span>Tunai Diterima</span>
            <span className="font-bold text-text-main tabular-nums">
              {formatRupiah(transaction.cashReceived)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartNewTransaction}
          autoFocus
          className="shadow-soft w-full rounded-full bg-dark-surface py-3.5 text-[14px] font-semibold text-on-dark-surface transition hover:opacity-90 active:scale-[0.99]"
        >
          Transaksi Baru
        </button>
      </div>
    </div>
  )
}
