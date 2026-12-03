import { CheckCircle2, PlusCircle, WifiOff } from 'lucide-react'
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-5 backdrop-blur-xs"
    >
      <div className="rucash-card w-full max-w-sm border border-white p-6 text-center shadow-2xl">
        <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#065F46]">
          <CheckCircle2 className="h-8 w-8 text-[#22C55E]" />
        </div>

        <h2
          id="tx-success-title"
          className="text-[20px] font-bold text-[#0F172A]"
        >
          Transaksi Berhasil!
        </h2>

        {transaction.queuedOffline && (
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-800">
            <WifiOff className="h-3.5 w-3.5" />
            <span>Tersimpan lokal • sinkron saat online</span>
          </div>
        )}

        <div className="mt-5 rounded-2xl border border-[#065F46]/15 bg-[#ECFDF5] px-4 py-5 text-[#065F46]">
          <p className="text-[12px] font-semibold tracking-wide uppercase">
            Uang Kembalian
          </p>
          <p className="mt-1 text-[32px] leading-tight font-extrabold tabular-nums">
            {formatRupiah(transaction.changeAmount)}
          </p>
        </div>

        <div className="mt-4 space-y-1.5 rounded-2xl bg-[#F4F7FC] px-4 py-3 text-[13px]">
          <div className="flex items-center justify-between text-[#526077]">
            <span>Total Belanja</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {formatRupiah(transaction.totalAmount)}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#526077]">
            <span>Uang Tunai Diterima</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {formatRupiah(transaction.cashReceived)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartNewTransaction}
          autoFocus
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.3)] transition hover:bg-[#2563EB] active:scale-[0.99]"
        >
          <PlusCircle className="h-5 w-5" />
          <span>Transaksi Baru</span>
        </button>
      </div>
    </div>
  )
}
