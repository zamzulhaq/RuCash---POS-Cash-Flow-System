import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  History,
  Package,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react'
import ConnectionStatusBadge from '../components/ConnectionStatusBadge'
import PaymentBottomSheet from '../components/kasir/PaymentBottomSheet'
import TransactionHistoryModal from '../components/kasir/TransactionHistoryModal'
import TransactionSuccessModal from '../components/kasir/TransactionSuccessModal'
import {
  computeSoldQtyByProduct,
  isTodayTimestamp,
} from '../lib/cashflow'
import {
  createTransaction,
  subscribeProducts,
  subscribeTransactions,
} from '../lib/firestoreService'
import { formatNumber, formatRupiah } from '../lib/format'

export default function KasirPage() {
  const navigate = useNavigate()

  const [products, setProducts] = useState([])
  const [isProductsLoading, setIsProductsLoading] = useState(true)
  const [transactions, setTransactions] = useState([])
  const [searchQuery, setSearchQuery] = useState('')

  // Map { [productId]: qty }
  const [cart, setCart] = useState({})
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false)
  const [isSubmittingTx, setIsSubmittingTx] = useState(false)
  const [txError, setTxError] = useState('')
  const [completedTx, setCompletedTx] = useState(null)

  useEffect(() => {
    const unsubProducts = subscribeProducts(
      (items) => {
        setProducts(items)
        setIsProductsLoading(false)
      },
      () => setIsProductsLoading(false),
    )

    const unsubTx = subscribeTransactions((items) => {
      setTransactions(items)
    })

    return () => {
      unsubProducts()
      unsubTx()
    }
  }, [])

  // Hitung jumlah terjual per produk dari transaksi 'completed'
  const soldQtyByProduct = useMemo(
    () => computeSoldQtyByProduct(transactions),
    [transactions],
  )

  const todayTransactions = useMemo(
    () => transactions.filter((tx) => isTodayTimestamp(tx.createdAt)),
    [transactions],
  )

  const todayCompletedCount = useMemo(
    () => todayTransactions.filter((tx) => tx.status === 'completed').length,
    [todayTransactions],
  )

  const enrichedProducts = useMemo(() => {
    return products.map((product) => {
      const initialStock = Math.max(0, Number(product.initialStock) || 0)
      const soldQty = soldQtyByProduct[product.id] || 0
      const remainingStock = Math.max(0, initialStock - soldQty)
      const inCartQty = cart[product.id] || 0
      const remainingAfterCart = Math.max(0, remainingStock - inCartQty)

      return {
        ...product,
        initialStock,
        soldQty,
        remainingStock,
        inCartQty,
        remainingAfterCart,
      }
    })
  }, [products, soldQtyByProduct, cart])

  const filteredProducts = useMemo(() => {
    const queryText = searchQuery.trim().toLowerCase()
    if (!queryText) return enrichedProducts
    return enrichedProducts.filter((item) =>
      (item.name || '').toLowerCase().includes(queryText),
    )
  }, [enrichedProducts, searchQuery])

  const cartItems = useMemo(() => {
    const list = []
    for (const product of enrichedProducts) {
      const qty = cart[product.id] || 0
      if (qty <= 0) continue
      const safeQty = Math.min(qty, product.remainingStock)
      if (safeQty <= 0) continue
      const sellPrice = Math.max(0, Number(product.sellPrice) || 0)
      list.push({
        productId: product.id,
        productName: product.name || '',
        ownershipType:
          product.ownershipType === 'consignment' ? 'consignment' : 'stand',
        ownerName: product.ownerName || '',
        costPrice: Math.max(0, Number(product.costPrice) || 0),
        sellPrice,
        qty: safeQty,
        subtotal: safeQty * sellPrice,
        availableStock: product.remainingStock,
      })
    }
    return list
  }, [enrichedProducts, cart])

  const totalCartQty = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.qty, 0),
    [cartItems],
  )

  const totalCartAmount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.subtotal, 0),
    [cartItems],
  )

  const handleAddToCart = (product) => {
    if (product.remainingAfterCart <= 0) return
    setCart((prev) => {
      const currentQty = prev[product.id] || 0
      if (currentQty >= product.remainingStock) return prev
      return {
        ...prev,
        [product.id]: currentQty + 1,
      }
    })
  }

  const handleIncrementCartItem = (productId) => {
    const target = enrichedProducts.find((p) => p.id === productId)
    if (!target) return
    setCart((prev) => {
      const currentQty = prev[productId] || 0
      if (currentQty >= target.remainingStock) return prev
      return {
        ...prev,
        [productId]: currentQty + 1,
      }
    })
  }

  const handleDecrementCartItem = (productId) => {
    setCart((prev) => {
      const currentQty = prev[productId] || 0
      if (currentQty <= 1) {
        const next = { ...prev }
        delete next[productId]
        if (Object.keys(next).length === 0) {
          setIsPaymentOpen(false)
        }
        return next
      }
      return {
        ...prev,
        [productId]: currentQty - 1,
      }
    })
  }

  const handleRemoveCartItem = (productId) => {
    setCart((prev) => {
      const next = { ...prev }
      delete next[productId]
      if (Object.keys(next).length === 0) {
        setIsPaymentOpen(false)
      }
      return next
    })
  }

  const handleBackToDashboard = () => {
    if (totalCartQty > 0) {
      setIsLeaveConfirmOpen(true)
      return
    }
    navigate('/dashboard')
  }

  const handleConfirmLeave = () => {
    setCart({})
    setIsLeaveConfirmOpen(false)
    navigate('/dashboard')
  }

  const handleCompleteTransaction = async ({ cashReceived, changeAmount }) => {
    if (cartItems.length === 0) return
    setIsSubmittingTx(true)
    setTxError('')

    try {
      const savedTx = await createTransaction({
        items: cartItems,
        totalAmount: totalCartAmount,
        cashReceived,
        changeAmount,
      })

      setIsPaymentOpen(false)
      setCompletedTx(savedTx)
    } catch (error) {
      setTxError(
        error?.message || 'Gagal menyimpan transaksi. Silakan coba lagi.',
      )
    } finally {
      setIsSubmittingTx(false)
    }
  }

  const handleStartNewTransaction = () => {
    setCart({})
    setCompletedTx(null)
    setTxError('')
  }

  return (
    <div className="min-h-dvh bg-[#F4F7FC] pb-28">
      {/* Minimalist Header (48px) */}
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/90 px-4 backdrop-blur-md">
        <div className="mx-auto flex h-12 max-w-2xl items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackToDashboard}
            className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FC] px-3 py-1.5 text-[12px] font-semibold text-[#0F172A] transition hover:bg-[#EFF6FF] hover:text-[#3B82F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              aria-label="Riwayat Transaksi"
              className="relative inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1.5 text-[12px] font-semibold text-[#3B82F6] transition hover:bg-[#DBEAFE]"
            >
              <History className="h-3.5 w-3.5" />
              <span>Riwayat</span>
              {todayCompletedCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#3B82F6] px-1 text-[10px] font-bold text-white tabular-nums">
                  {todayCompletedCount}
                </span>
              )}
            </button>

            <ConnectionStatusBadge compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {/* Search Bar Cepat */}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari produk..."
            className="w-full rounded-full border border-white bg-white py-3 pr-10 pl-11 text-[14px] text-[#0F172A] shadow-[0_4px_20px_rgba(0,0,0,0.03)] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Katalog Produk (Grid 2 Kolom) */}
        {isProductsLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="rucash-card h-36 animate-pulse bg-white/80 p-4"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rucash-card flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
              <Package className="h-6 w-6" />
            </div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">
              {products.length === 0
                ? 'Belum Ada Produk di Katalog'
                : 'Produk Tidak Ditemukan'}
            </h2>
            <p className="mt-1 max-w-xs text-[13px] text-[#526077]">
              {products.length === 0
                ? 'Tambahkan produk terlebih dahulu melalui tab Master Produk di Dashboard.'
                : 'Coba kata kunci lain untuk mencari produk.'}
            </p>
            {products.length === 0 && (
              <button
                type="button"
                onClick={handleBackToDashboard}
                className="mt-4 rounded-full bg-[#3B82F6] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm hover:bg-[#2563EB]"
              >
                Ke Dashboard
              </button>
            )}
          </div>
        ) : (
          <section
            aria-label="Katalog Produk Kasir"
            className="grid grid-cols-2 gap-3"
          >
            {filteredProducts.map((product) => {
              const isOutOfStock = product.remainingAfterCart <= 0
              const hasInCart = product.inCartQty > 0

              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => handleAddToCart(product)}
                  className={`rucash-card relative flex flex-col justify-between border p-4 text-left transition active:scale-[0.98] ${
                    isOutOfStock
                      ? 'cursor-not-allowed border-slate-200/70 opacity-55'
                      : hasInCart
                        ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/15 hover:shadow-md'
                        : 'border-white hover:border-[#3B82F6]/30 hover:shadow-md'
                  }`}
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                          isOutOfStock
                            ? 'bg-rose-100 text-rose-700'
                            : product.remainingStock <= 5
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-[#F0FDF4] text-[#15803D]'
                        }`}
                      >
                        {isOutOfStock
                          ? 'Habis'
                          : `Sisa: ${formatNumber(product.remainingStock)} pcs`}
                      </span>

                      {hasInCart && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#3B82F6] px-1.5 text-[10px] font-bold text-white tabular-nums">
                          {product.inCartQty}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 line-clamp-2 text-[14px] leading-snug font-semibold text-[#0F172A]">
                      {product.name}
                    </h3>
                  </div>

                  <p className="mt-3 text-[16px] font-bold text-[#3B82F6] tabular-nums">
                    {formatRupiah(product.sellPrice)}
                  </p>
                </button>
              )
            })}
          </section>
        )}
      </main>

      {/* Floating Cart Bar (muncul saat >= 1 item) */}
      {totalCartQty > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
          <div className="pointer-events-auto flex w-full max-w-2xl items-center justify-between rounded-full bg-[#0F172A] py-2.5 pr-2.5 pl-4 text-white shadow-[0_14px_34px_rgba(15,23,42,0.34)]">
            <div className="flex items-center gap-3">
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                <ShoppingBag className="h-4.5 w-4.5 text-[#93C5FD]" />
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#3B82F6] px-1 text-[10px] font-bold text-white tabular-nums">
                  {totalCartQty}
                </span>
              </span>
              <div>
                <p className="text-[11px] text-slate-300 tabular-nums">
                  {totalCartQty} item dipilih
                </p>
                <p className="text-[16px] font-bold tabular-nums">
                  {formatRupiah(totalCartAmount)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setTxError('')
                setIsPaymentOpen(true)
              }}
              className="rounded-full bg-[#3B82F6] px-6 py-2.5 text-[14px] font-semibold text-white shadow-[0_6px_16px_rgba(59,130,246,0.4)] transition hover:bg-[#2563EB] active:scale-[0.98]"
            >
              Bayar
            </button>
          </div>
        </div>
      )}

      {/* Bottom Sheet Pembayaran Tunai */}
      {isPaymentOpen && cartItems.length > 0 && (
        <PaymentBottomSheet
          cartItems={cartItems}
          totalAmount={totalCartAmount}
          onIncrementItem={handleIncrementCartItem}
          onDecrementItem={handleDecrementCartItem}
          onRemoveItem={handleRemoveCartItem}
          onClose={() => setIsPaymentOpen(false)}
          onCompleteTransaction={handleCompleteTransaction}
          isSubmitting={isSubmittingTx}
          errorMessage={txError}
        />
      )}

      {/* Modal Konfirmasi Sukses Transaksi */}
      {completedTx && (
        <TransactionSuccessModal
          transaction={completedTx}
          onStartNewTransaction={handleStartNewTransaction}
        />
      )}

      {/* Modal Riwayat & Void Transaksi */}
      {isHistoryOpen && (
        <TransactionHistoryModal
          todayTransactions={todayTransactions}
          onClose={() => setIsHistoryOpen(false)}
        />
      )}

      {/* Dialog Konfirmasi Kosongkan Keranjang saat Kembali ke Dashboard */}
      {isLeaveConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-5 backdrop-blur-xs"
        >
          <div className="rucash-card w-full max-w-sm p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-[17px] font-semibold text-[#0F172A]">
              Kosongkan Keranjang?
            </h2>
            <p className="mt-1.5 text-[13px] text-[#526077]">
              Masih ada <strong className="text-[#0F172A]">{totalCartQty} item</strong>{' '}
              di keranjang aktif. Kembali ke Dashboard akan mengosongkan
              keranjang ini.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setIsLeaveConfirmOpen(false)}
                className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#526077] hover:bg-slate-50"
              >
                Tetap di Kasir
              </button>
              <button
                type="button"
                onClick={handleConfirmLeave}
                className="flex-1 rounded-full bg-[#3B82F6] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#2563EB]"
              >
                Ya, Kembali
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
