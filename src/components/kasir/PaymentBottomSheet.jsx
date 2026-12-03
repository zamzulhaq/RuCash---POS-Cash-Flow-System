import { useState } from 'react'
import { Trash2, X } from 'lucide-react'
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

  const totalQty = cartItems.reduce((sum, item) => sum + item.qty, 0)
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-text-main/40 backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <div className="shadow-float flex max-h-[92dvh] w-full max-w-md flex-col rounded-t-[28px] bg-surface sm:rounded-[28px]">
        {/* Drag Handle & Header */}
        <div className="shrink-0 px-6 pt-3 pb-3">
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-outline-variant sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <h2
              id="payment-sheet-title"
              className="text-[18px] font-bold text-text-main"
            >
              Pembayaran Tunai
            </h2>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-surface-tint px-3 py-1 text-[12px] font-semibold text-primary-dark tabular-nums">
                {totalQty} Item
              </span>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                aria-label="Tutup pembayaran"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-app text-text-muted transition hover:text-text-main"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 pb-6"
        >
          {/* Daftar Item Keranjang */}
          <div className="flex max-h-48 flex-col divide-y divide-outline-variant overflow-y-auto">
            {cartItems.map((item) => {
              const canIncrement = item.qty < item.availableStock
              return (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[15px] font-bold text-text-main">
                      {item.productName}
                    </span>
                    <span className="text-[12px] font-medium text-text-muted tabular-nums">
                      {formatRupiah(item.sellPrice)} × {item.qty}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onDecrementItem(item.productId)}
                      aria-label={`Kurangi ${item.productName}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-bg-app text-[15px] font-bold text-text-main transition hover:bg-outline-variant"
                    >
                      −
                    </button>
                    <span className="w-6 text-center text-[14px] font-bold text-text-main tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      disabled={!canIncrement}
                      onClick={() => onIncrementItem(item.productId)}
                      aria-label={`Tambah ${item.productName}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[15px] font-bold text-on-primary transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      ＋
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.productId)}
                      aria-label={`Hapus ${item.productName}`}
                      className="ml-1 flex h-7 w-7 items-center justify-center rounded-full bg-error-surface text-on-error-surface transition hover:opacity-85"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Total Tagihan */}
          <div className="flex items-center justify-between rounded-[24px] bg-bg-app p-4">
            <span className="text-[15px] font-bold text-text-muted">
              Total Tagihan
            </span>
            <span className="text-[22px] font-bold text-text-main tabular-nums">
              {formatRupiah(totalAmount)}
            </span>
          </div>

          {/* Input Tunai Diterima + Quick Cash */}
          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="cash-received-input"
              className="flex flex-col gap-1"
            >
              <span className="text-[12px] font-semibold text-text-muted">
                Uang Tunai Diterima
              </span>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3.5 text-[15px] font-bold text-text-muted">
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
                  className="w-full rounded-[16px] border border-outline-variant bg-bg-app py-2.5 pr-4 pl-11 text-[22px] font-bold text-text-main tabular-nums placeholder:font-normal placeholder:text-text-muted/50 transition focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
                />
              </div>
            </label>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setCashReceived(totalAmount)}
                className={`rounded-full py-2 text-[12px] font-semibold transition ${
                  cashReceived === totalAmount && totalAmount > 0
                    ? 'bg-dark-surface text-on-dark-surface'
                    : 'bg-bg-app text-primary-dark hover:bg-surface-tint'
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
                    className={`rounded-full py-2 text-[12px] font-semibold tabular-nums transition ${
                      isSelected
                        ? 'bg-dark-surface text-on-dark-surface'
                        : 'bg-bg-app text-text-main hover:bg-surface-tint'
                    }`}
                  >
                    {formatRupiah(amount)}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Highlight Hijau Uang Kembalian */}
          <div
            className={`flex flex-col items-center justify-center rounded-[24px] p-4 text-center transition ${
              isCashSufficient
                ? 'bg-success-surface text-on-success-surface'
                : 'bg-error-surface text-on-error-surface'
            }`}
          >
            <span className="text-[12px] font-semibold tracking-wide uppercase">
              {isCashSufficient
                ? 'Uang Kembalian'
                : cashReceived === 0
                  ? 'Masukkan Nominal Tunai'
                  : 'Kurang Bayar'}
            </span>
            <span className="mt-1 text-[30px] leading-tight font-extrabold tabular-nums">
              {isCashSufficient
                ? formatRupiah(changeAmount)
                : formatRupiah(Math.max(0, totalAmount - cashReceived))}
            </span>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-[16px] bg-error-surface px-4 py-2.5 text-[12px] font-semibold text-on-error-surface"
            >
              {errorMessage}
            </p>
          )}

          {/* Action Submit */}
          <button
            type="submit"
            disabled={!isCashSufficient || isSubmitting}
            className="shadow-soft w-full rounded-full bg-primary py-3.5 text-[14px] font-semibold text-on-primary transition hover:bg-primary-light active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Menyimpan Transaksi...' : 'Selesaikan Transaksi'}
          </button>
        </form>
      </div>
    </div>
  )
}
