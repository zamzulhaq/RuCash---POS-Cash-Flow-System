import { useState } from 'react'
import {
  Banknote,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react'
import {
  formatNumber,
  formatRupiah,
  parseNumericInput,
} from '../../lib/format'

const QUICK_CASH_AMOUNTS = [5000, 10000, 20000, 50000, 100000]

export default function PaymentBottomSheet({
  cartItems,
  totalAmount,
  onIncrementItem,
  onDecrementItem,
  onRemoveItem,
  onClose,
  onCompleteTransaction,
  isSubmitting,
  errorMessage,
}) {
  const [cashReceived, setCashReceived] = useState(0)

  const changeAmount = cashReceived - totalAmount
  const isCashSufficient = totalAmount > 0 && cashReceived >= totalAmount

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!isCashSufficient || isSubmitting) return
    onCompleteTransaction({
      cashReceived,
      changeAmount,
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-[32px] bg-white shadow-2xl sm:rounded-[28px]">
        {/* Drag Handle & Header */}
        <div className="shrink-0 px-6 pt-3 pb-4">
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
                <Banknote className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="payment-sheet-title"
                  className="text-[17px] font-semibold text-[#0F172A]"
                >
                  Pembayaran Tunai
                </h2>
                <p className="text-[12px] text-[#526077]">
                  100% Cash • Hitung kembalian otomatis
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Tutup pembayaran"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-[#526077] transition hover:bg-slate-200 hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-6 pb-6"
        >
          {/* Daftar Item Keranjang */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[12px] font-semibold tracking-wide text-[#526077] uppercase">
                <ShoppingCart className="h-3.5 w-3.5 text-[#3B82F6]" />
                <span>Daftar Belanja ({cartItems.length} item)</span>
              </span>
              <span className="text-[14px] font-bold text-[#0F172A] tabular-nums">
                Total: {formatRupiah(totalAmount)}
              </span>
            </div>

            <div className="max-h-48 space-y-2 overflow-y-auto rounded-2xl bg-[#F4F7FC] p-3">
              {cartItems.map((item) => {
                const canIncrement = item.qty < item.availableStock
                return (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-[#526077] tabular-nums">
                        {formatRupiah(item.sellPrice)} × {item.qty} ={' '}
                        <strong className="text-[#3B82F6]">
                          {formatRupiah(item.subtotal)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDecrementItem(item.productId)}
                        aria-label={`Kurangi ${item.productName}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F4F7FC] text-[#0F172A] transition hover:bg-slate-200"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>

                      <span className="w-6 text-center text-[13px] font-bold text-[#0F172A] tabular-nums">
                        {item.qty}
                      </span>

                      <button
                        type="button"
                        disabled={!canIncrement}
                        onClick={() => onIncrementItem(item.productId)}
                        aria-label={`Tambah ${item.productName}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFF6FF] text-[#3B82F6] transition hover:bg-[#DBEAFE] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId)}
                        aria-label={`Hapus ${item.productName}`}
                        className="ml-1 flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Input Uang Diterima */}
          <div>
            <label
              htmlFor="cash-received-input"
              className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
            >
              Uang Diterima dari Pembeli
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[15px] font-bold text-[#526077]">
                Rp
              </span>
              <input
                id="cash-received-input"
                type="text"
                inputMode="numeric"
                value={cashReceived > 0 ? formatNumber(cashReceived) : ''}
                onChange={(e) =>
                  setCashReceived(parseNumericInput(e.target.value))
                }
                placeholder="0"
                className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] py-3.5 pr-4 pl-12 text-[20px] font-bold text-[#0F172A] tabular-nums placeholder:font-normal placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
              />
            </div>

            {/* Quick Cash Buttons */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setCashReceived(totalAmount)}
                className={`rounded-full border px-3 py-2 text-[12px] font-semibold transition ${
                  cashReceived === totalAmount && totalAmount > 0
                    ? 'border-[#3B82F6] bg-[#3B82F6] text-white shadow-xs'
                    : 'border-[#3B82F6]/30 bg-[#EFF6FF] text-[#3B82F6] hover:bg-[#DBEAFE]'
                }`}
              >
                Uang Pas
              </button>

              {QUICK_CASH_AMOUNTS.map((amount) => {
                const isSelected = cashReceived === amount
                return (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setCashReceived(amount)}
                    className={`rounded-full border px-3 py-2 text-[12px] font-semibold tabular-nums transition ${
                      isSelected
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-slate-200 bg-white text-[#0F172A] hover:border-[#3B82F6]/40 hover:bg-[#F4F7FC]'
                    }`}
                  >
                    {formatRupiah(amount)}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Highlight Uang Kembalian */}
          <div
            className={`rounded-2xl border p-4 text-center transition ${
              isCashSufficient
                ? 'border-[#065F46]/15 bg-[#ECFDF5] text-[#065F46]'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <p className="text-[12px] font-semibold tracking-wide uppercase">
              {isCashSufficient
                ? 'Uang Kembalian'
                : cashReceived === 0
                  ? 'Masukkan Nominal Uang Tunai'
                  : 'Uang Tunai Kurang'}
            </p>
            <p className="mt-1 text-[30px] leading-tight font-extrabold tabular-nums">
              {isCashSufficient
                ? formatRupiah(changeAmount)
                : formatRupiah(Math.max(0, totalAmount - cashReceived))}
            </p>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-600"
            >
              {errorMessage}
            </p>
          )}

          {/* Action Submit */}
          <button
            type="submit"
            disabled={!isCashSufficient || isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-6 py-4 text-[15px] font-semibold text-white shadow-[0_10px_24px_rgba(59,130,246,0.32)] transition hover:bg-[#2563EB] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>
              {isSubmitting ? 'Menyimpan Transaksi...' : 'Selesaikan Transaksi'}
            </span>
          </button>
        </form>
      </div>
    </div>
  )
}
