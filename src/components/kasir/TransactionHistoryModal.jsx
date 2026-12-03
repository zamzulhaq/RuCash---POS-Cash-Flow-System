import { useState } from 'react'
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  ReceiptText,
  X,
} from 'lucide-react'
import { formatTimeWIB } from '../../lib/cashflow'
import { voidTransaction } from '../../lib/firestoreService'
import { formatRupiah } from '../../lib/format'

export default function TransactionHistoryModal({
  todayTransactions,
  onClose,
}) {
  const [confirmingTxId, setConfirmingTxId] = useState(null)
  const [voidingTxId, setVoidingTxId] = useState(null)
  const [voidError, setVoidError] = useState('')

  const completedTotal = todayTransactions
    .filter((tx) => tx.status === 'completed')
    .reduce((sum, tx) => sum + (Number(tx.totalAmount) || 0), 0)

  const completedCount = todayTransactions.filter(
    (tx) => tx.status === 'completed',
  ).length

  const handleConfirmVoid = async (txId) => {
    setVoidingTxId(txId)
    setVoidError('')
    try {
      await voidTransaction(txId)
      setConfirmingTxId(null)
    } catch (error) {
      setVoidError(
        error?.message || 'Gagal membatalkan transaksi. Silakan coba lagi.',
      )
    } finally {
      setVoidingTxId(null)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-[32px] bg-white shadow-2xl sm:rounded-[28px]">
        {/* Header */}
        <div className="shrink-0 border-b border-slate-100 px-6 pt-3 pb-4">
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
                <ReceiptText className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="history-modal-title"
                  className="text-[17px] font-semibold text-[#0F172A]"
                >
                  Riwayat Transaksi Hari Ini
                </h2>
                <p className="text-[12px] text-[#526077] tabular-nums">
                  {completedCount} transaksi selesai • Omzet{' '}
                  <strong className="text-[#0F172A]">
                    {formatRupiah(completedTotal)}
                  </strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup riwayat transaksi"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-[#526077] transition hover:bg-slate-200 hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {voidError && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-600"
            >
              {voidError}
            </div>
          )}

          {todayTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4F7FC] text-slate-400">
                <ReceiptText className="h-6 w-6" />
              </div>
              <p className="text-[14px] font-semibold text-[#0F172A]">
                Belum Ada Transaksi Hari Ini
              </p>
              <p className="mt-1 text-[12px] text-[#526077]">
                Transaksi yang selesai akan muncul otomatis di sini.
              </p>
            </div>
          ) : (
            todayTransactions.map((tx) => {
              const isVoided = tx.status === 'voided'
              const isConfirming = confirmingTxId === tx.id
              const isVoiding = voidingTxId === tx.id
              const items = Array.isArray(tx.items) ? tx.items : []

              return (
                <article
                  key={tx.id}
                  className={`rounded-2xl border p-4 transition ${
                    isVoided
                      ? 'border-slate-200/80 bg-slate-50/90 opacity-75'
                      : 'border-slate-100 bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#526077] tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{formatTimeWIB(tx.createdAt)}</span>
                    </span>

                    {isVoided ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                        <Ban className="h-3 w-3" />
                        <span>Dibatalkan</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#065F46]">
                        <CheckCircle2 className="h-3 w-3 text-[#22C55E]" />
                        <span>Selesai</span>
                      </span>
                    )}
                  </div>

                  {/* Daftar Item */}
                  <ul className="mt-2.5 space-y-1 border-y border-slate-200/70 py-2.5">
                    {items.map((item, idx) => (
                      <li
                        key={`${tx.id}-${item.productId || idx}`}
                        className="flex items-center justify-between gap-2 text-[13px]"
                      >
                        <span
                          className={`truncate ${
                            isVoided
                              ? 'text-[#526077] line-through'
                              : 'text-[#0F172A]'
                          }`}
                        >
                          <strong className="tabular-nums">{item.qty}×</strong>{' '}
                          {item.productName}
                        </span>
                        <span className="shrink-0 font-medium text-[#526077] tabular-nums">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* Footer Total & Void Action */}
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[#526077]">Total Bayar</p>
                      <p
                        className={`text-[16px] font-bold tabular-nums ${
                          isVoided
                            ? 'text-slate-400 line-through'
                            : 'text-[#0F172A]'
                        }`}
                      >
                        {formatRupiah(tx.totalAmount)}
                      </p>
                    </div>

                    {!isVoided && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => setConfirmingTxId(tx.id)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        <span>Batalkan (Void)</span>
                      </button>
                    )}
                  </div>

                  {/* Konfirmasi Void Inline */}
                  {!isVoided && isConfirming && (
                    <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3">
                      <p className="flex items-start gap-1.5 text-[12px] font-medium text-rose-700">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                          Batalkan transaksi ini? Stok produk akan dikembalikan
                          dan transaksi dikecualikan dari laporan.
                        </span>
                      </p>
                      <div className="mt-2.5 flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={isVoiding}
                          onClick={() => setConfirmingTxId(null)}
                          className="rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-[#526077] hover:bg-slate-100"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={isVoiding}
                          onClick={() => handleConfirmVoid(tx.id)}
                          className="rounded-full bg-rose-600 px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                        >
                          {isVoiding ? 'Memproses...' : 'Ya, Void Transaksi'}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
