import { useMemo, useState } from 'react'
import { AlertTriangle, Pencil, Trash2, X } from 'lucide-react'
import {
  computeSoldQtyByProduct,
  formatTimeWIB,
  isTodayTimestamp,
} from '../../lib/cashflow'
import {
  deleteTransaction,
  updateTransaction,
  voidTransaction,
} from '../../lib/firestoreService'
import {
  formatNumber,
  formatRupiah,
  parseNumericInput,
} from '../../lib/format'

export default function TransactionHistoryModal({
  transactions = [],
  products = [],
  standName = '',
  backLabel = '← Kasir',
  onlyToday = false,
  onClose,
}) {
  const [filterStatus, setFilterStatus] = useState('all')
  const [confirmAction, setConfirmAction] = useState(null) // { type: 'void' | 'delete', txId }
  const [busyTxId, setBusyTxId] = useState(null)
  const [actionError, setActionError] = useState('')

  // State untuk Modal Edit Transaksi
  const [editingTx, setEditingTx] = useState(null)
  const [editItems, setEditItems] = useState([])
  const [editCashReceived, setEditCashReceived] = useState(0)
  const [editStatus, setEditStatus] = useState('completed')
  const [editError, setEditError] = useState('')
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  const baseTransactions = useMemo(() => {
    if (!onlyToday) return transactions
    return transactions.filter((tx) => isTodayTimestamp(tx.createdAt))
  }, [transactions, onlyToday])

  const filteredTransactions = useMemo(() => {
    return baseTransactions.filter((tx) => {
      if (filterStatus === 'all') return true
      if (filterStatus === 'completed') return tx.status === 'completed'
      if (filterStatus === 'voided') return tx.status === 'voided'
      return true
    })
  }, [baseTransactions, filterStatus])

  const productById = useMemo(() => {
    const map = {}
    for (const p of products) {
      map[p.id] = p
    }
    return map
  }, [products])

  const soldQtyAll = useMemo(
    () => computeSoldQtyByProduct(transactions),
    [transactions],
  )

  const openEditModal = (tx) => {
    setEditingTx(tx)
    const itemsCopy = (Array.isArray(tx.items) ? tx.items : []).map((item) => ({
      ...item,
      qty: Math.max(1, Number(item.qty) || 1),
      sellPrice: Math.max(0, Number(item.sellPrice) || 0),
      costPrice: Math.max(0, Number(item.costPrice) || 0),
      subtotal:
        (Math.max(1, Number(item.qty) || 1) *
          Math.max(0, Number(item.sellPrice) || 0)),
    }))
    setEditItems(itemsCopy)
    setEditCashReceived(Math.max(0, Number(tx.cashReceived) || 0))
    setEditStatus(tx.status === 'voided' ? 'voided' : 'completed')
    setEditError('')
  }

  const closeEditModal = () => {
    if (isSavingEdit) return
    setEditingTx(null)
    setEditError('')
  }

  // Batas maksimum qty item saat mengedit transaksi (memperhitungkan stok saat ini + qty lama di nota ini jika status lama 'completed')
  const getMaxAllowedQty = (item) => {
    const prod = productById[item.productId]
    if (!prod) return 999
    const initialStock = Math.max(0, Number(prod.initialStock) || 0)
    const totalSold = soldQtyAll[item.productId] || 0
    const origTxItem =
      editingTx?.status === 'completed'
        ? (editingTx.items || []).find((i) => i.productId === item.productId)
        : null
    const origQty = origTxItem ? Math.max(0, Number(origTxItem.qty) || 0) : 0
    const soldByOthers = Math.max(0, totalSold - origQty)
    return Math.max(0, initialStock - soldByOthers)
  }

  const handleEditIncrement = (productId) => {
    setEditItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item
        const maxAllowed = getMaxAllowedQty(item)
        if (item.qty >= maxAllowed) return item
        const nextQty = item.qty + 1
        return { ...item, qty: nextQty, subtotal: nextQty * item.sellPrice }
      }),
    )
    if (editError) setEditError('')
  }

  const handleEditDecrement = (productId) => {
    setEditItems((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item
          const nextQty = item.qty - 1
          return { ...item, qty: nextQty, subtotal: nextQty * item.sellPrice }
        })
        .filter((item) => item.qty > 0),
    )
    if (editError) setEditError('')
  }

  const handleEditRemoveItem = (productId) => {
    setEditItems((prev) => prev.filter((item) => item.productId !== productId))
    if (editError) setEditError('')
  }

  const editTotalAmount = useMemo(
    () => editItems.reduce((sum, item) => sum + item.qty * item.sellPrice, 0),
    [editItems],
  )
  const editChangeAmount = editCashReceived - editTotalAmount

  const handleSaveEdit = async (event) => {
    event.preventDefault()
    if (!editingTx) return

    if (editItems.length === 0) {
      setEditError(
        'Minimal 1 item harus ada di nota. Gunakan tombol Hapus jika ingin menghapus transaksi.',
      )
      return
    }
    if (editStatus === 'completed' && editCashReceived < editTotalAmount) {
      setEditError(
        'Uang tunai diterima tidak boleh kurang dari total tagihan.',
      )
      return
    }

    // Validasi stok untuk status 'completed'
    if (editStatus === 'completed') {
      for (const item of editItems) {
        const maxAllowed = getMaxAllowedQty(item)
        if (item.qty > maxAllowed) {
          setEditError(
            `Stok ${item.productName} tidak mencukupi (maksimal ${maxAllowed} pcs).`,
          )
          return
        }
      }
    }

    setIsSavingEdit(true)
    setEditError('')

    try {
      await updateTransaction(editingTx.id, {
        items: editItems,
        cashReceived: editCashReceived,
        status: editStatus,
      })
      setEditingTx(null)
    } catch (error) {
      setEditError(
        error?.message || 'Gagal memperbarui transaksi. Silakan coba lagi.',
      )
    } finally {
      setIsSavingEdit(false)
    }
  }

  const handleConfirmVoidOrDelete = async () => {
    if (!confirmAction) return
    setBusyTxId(confirmAction.txId)
    setActionError('')
    try {
      if (confirmAction.type === 'void') {
        await voidTransaction(confirmAction.txId)
      } else {
        await deleteTransaction(confirmAction.txId)
      }
      setConfirmAction(null)
    } catch (error) {
      setActionError(
        error?.message || 'Gagal memproses transaksi. Silakan coba lagi.',
      )
    } finally {
      setBusyTxId(null)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-bg-app"
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 py-5">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="shadow-soft inline-flex items-center gap-1 rounded-full bg-surface px-3.5 py-1.5 text-[12px] font-semibold text-text-muted transition hover:text-text-main"
          >
            <span>{backLabel}</span>
          </button>

          <span className="rounded-full bg-surface-tint px-3 py-1.5 text-[12px] font-semibold text-primary-dark tabular-nums">
            {baseTransactions.length} Transaksi
          </span>
        </header>

        {/* Page Title */}
        <div className="flex flex-col gap-0.5">
          <h1
            id="history-modal-title"
            className="text-[22px] leading-[28px] font-bold text-text-main"
          >
            Riwayat Transaksi
          </h1>
          <p className="text-[12px] font-medium text-text-muted">
            {standName || 'RuCash Stand'} • Muslimahpreneur Day
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'completed', label: 'Selesai' },
            { id: 'voided', label: 'Dibatalkan' },
          ].map((pill) => {
            const active = filterStatus === pill.id
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilterStatus(pill.id)}
                className={`rounded-full px-4 py-1.5 text-[12px] font-semibold transition ${
                  active
                    ? 'bg-dark-surface text-on-dark-surface'
                    : 'shadow-soft bg-surface text-text-muted hover:text-text-main'
                }`}
              >
                {pill.label}
              </button>
            )
          })}
        </div>

        {actionError && (
          <div
            role="alert"
            className="rounded-[16px] bg-error-surface px-4 py-2.5 text-[12px] font-semibold text-on-error-surface"
          >
            {actionError}
          </div>
        )}

        {/* Transaction List */}
        <div className="flex flex-1 flex-col gap-2.5 pb-8">
          {filteredTransactions.length === 0 ? (
            <p className="rucash-card p-6 text-center text-[14px] font-medium text-text-muted">
              Belum ada transaksi pada filter ini.
            </p>
          ) : (
            filteredTransactions.map((tx, idx) => {
              const isVoided = tx.status === 'voided'
              const items = Array.isArray(tx.items) ? tx.items : []
              const itemsSummary = items
                .map((i) => `${i.qty}× ${i.productName}`)
                .join(', ')
              const txNumber = String(
                baseTransactions.length - idx,
              ).padStart(3, '0')
              const isConfirmingThis = confirmAction?.txId === tx.id
              const isBusy = busyTxId === tx.id

              return (
                <article
                  key={tx.id}
                  className={`flex flex-col gap-2.5 rounded-[24px] p-4 transition ${
                    isVoided
                      ? 'border border-outline-variant bg-bg-app'
                      : 'rucash-card'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-text-muted tabular-nums">
                      #TRX-{txNumber} • {formatTimeWIB(tx.createdAt)} WIB
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                        isVoided
                          ? 'bg-error-surface text-on-error-surface'
                          : 'bg-success-surface text-on-success-surface'
                      }`}
                    >
                      {isVoided ? 'Dibatalkan' : 'Selesai'}
                    </span>
                  </div>

                  <p
                    className={`text-[14px] font-medium ${
                      isVoided
                        ? 'text-text-muted line-through'
                        : 'text-text-main'
                    }`}
                  >
                    {itemsSummary || 'Transaksi Tunai'}
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span
                      className={`text-[18px] font-bold tabular-nums ${
                        isVoided ? 'text-text-muted' : 'text-text-main'
                      }`}
                    >
                      {formatRupiah(tx.totalAmount)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(tx)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-semibold text-text-main transition hover:bg-surface-tint ${
                          isVoided ? 'bg-surface' : 'bg-bg-app'
                        }`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>

                      {!isVoided && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({ type: 'void', txId: tx.id })
                          }
                          className="rounded-full bg-bg-app px-3 py-1 text-[12px] font-semibold text-on-error-surface transition hover:bg-error-surface"
                        >
                          Void
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({ type: 'delete', txId: tx.id })
                        }
                        aria-label="Hapus transaksi"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-error-surface text-on-error-surface transition hover:opacity-85"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Konfirmasi Inline Void / Hapus */}
                  {isConfirmingThis && (
                    <div className="mt-1 rounded-[16px] bg-error-surface p-3">
                      <p className="flex items-start gap-1.5 text-[12px] font-semibold text-on-error-surface">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                          {confirmAction.type === 'void'
                            ? 'Batalkan (Void) transaksi ini? Stok akan dikembalikan dan dikecualikan dari laporan.'
                            : 'Hapus permanen transaksi ini dari Firestore? Stok produk otomatis kembali.'}
                        </span>
                      </p>
                      <div className="mt-2.5 flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmAction(null)}
                          className="rounded-full bg-surface px-3 py-1.5 text-[12px] font-semibold text-text-main"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={handleConfirmVoidOrDelete}
                          className="rounded-full bg-error px-3.5 py-1.5 text-[12px] font-semibold text-on-error disabled:opacity-60"
                        >
                          {isBusy
                            ? 'Memproses...'
                            : confirmAction.type === 'void'
                              ? 'Ya, Void'
                              : 'Ya, Hapus'}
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

      {/* Modal Edit Transaksi (Stepper Item + Uang Diterima + Status) */}
      {editingTx && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 flex items-center justify-center bg-text-main/45 p-5 backdrop-blur-[2px]"
        >
          <div className="shadow-float max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-[24px] bg-surface p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-text-main">
                Edit Transaksi
              </h2>
              <button
                type="button"
                onClick={closeEditModal}
                aria-label="Tutup edit"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-app text-text-muted hover:text-text-main"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-3.5">
              {/* Item Stepper List */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold text-text-muted">
                  Rincian Item Nota
                </span>
                <div className="flex max-h-44 flex-col divide-y divide-outline-variant overflow-y-auto rounded-[16px] bg-bg-app px-3 py-1">
                  {editItems.length === 0 ? (
                    <p className="py-4 text-center text-[12px] font-medium text-text-muted">
                      Semua item dihapus.
                    </p>
                  ) : (
                    editItems.map((item) => {
                      const maxAllowed = getMaxAllowedQty(item)
                      return (
                        <div
                          key={item.productId}
                          className="flex items-center justify-between gap-2 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-bold text-text-main">
                              {item.productName}
                            </p>
                            <p className="text-[11px] font-medium text-text-muted tabular-nums">
                              {formatRupiah(item.sellPrice)} × {item.qty}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleEditDecrement(item.productId)
                              }
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-surface text-[13px] font-bold text-text-main"
                            >
                              −
                            </button>
                            <span className="w-5 text-center text-[12px] font-bold tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              disabled={item.qty >= maxAllowed}
                              onClick={() =>
                                handleEditIncrement(item.productId)
                              }
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[13px] font-bold text-on-primary disabled:opacity-40"
                            >
                              ＋
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleEditRemoveItem(item.productId)
                              }
                              aria-label={`Hapus ${item.productName}`}
                              className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-error-surface text-on-error-surface"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {/* Total Baru */}
              <div className="flex items-center justify-between rounded-[16px] bg-bg-app px-3.5 py-2.5 text-[13px]">
                <span className="font-semibold text-text-muted">
                  Total Tagihan Baru
                </span>
                <span className="text-[16px] font-bold text-text-main tabular-nums">
                  {formatRupiah(editTotalAmount)}
                </span>
              </div>

              {/* Uang Diterima */}
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-text-muted">
                  Uang Tunai Diterima (Rp)
                </span>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-3.5 text-[13px] font-semibold text-text-muted">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={
                      editCashReceived > 0 ? formatNumber(editCashReceived) : ''
                    }
                    onChange={(e) => {
                      setEditCashReceived(parseNumericInput(e.target.value))
                      if (editError) setEditError('')
                    }}
                    className="w-full rounded-[16px] border border-outline-variant bg-bg-app py-2 pr-3 pl-10 text-[15px] font-bold text-text-main tabular-nums focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                </div>
              </label>

              {/* Preview Kembalian */}
              <div
                className={`flex items-center justify-between rounded-[16px] px-3.5 py-2.5 text-[13px] font-semibold ${
                  editChangeAmount >= 0
                    ? 'bg-success-surface text-on-success-surface'
                    : 'bg-error-surface text-on-error-surface'
                }`}
              >
                <span>
                  {editChangeAmount >= 0 ? 'Kembalian' : 'Kurang Bayar'}
                </span>
                <span className="font-bold tabular-nums">
                  {formatRupiah(Math.abs(editChangeAmount))}
                </span>
              </div>

              {/* Status Transaksi */}
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-text-muted">
                  Status Transaksi
                </span>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3 py-2 text-[14px] font-medium text-text-main focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
                >
                  <option value="completed">Selesai</option>
                  <option value="voided">Dibatalkan (Void)</option>
                </select>
              </label>

              {editError && (
                <p
                  role="alert"
                  className="rounded-[16px] bg-error-surface px-3 py-2 text-[12px] font-semibold text-on-error-surface"
                >
                  {editError}
                </p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={closeEditModal}
                  className="flex-1 rounded-full bg-bg-app py-2.5 text-[14px] font-semibold text-text-main"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="flex-1 rounded-full bg-primary py-2.5 text-[14px] font-semibold text-on-primary hover:bg-primary-light disabled:opacity-60"
                >
                  {isSavingEdit ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
