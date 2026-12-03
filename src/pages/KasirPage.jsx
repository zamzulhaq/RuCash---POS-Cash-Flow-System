import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Handshake,
  Package,
  ReceiptText,
  Search,
  Store,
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
  DEFAULT_STAND_PROFILE,
  subscribeProducts,
  subscribeStandProfile,
  subscribeTransactions,
} from '../lib/firestoreService'
import { formatNumber, formatRupiah } from '../lib/format'

export default function KasirPage() {
  const navigate = useNavigate()

  const [standProfile, setStandProfile] = useState(DEFAULT_STAND_PROFILE)
  const [products, setProducts] = useState([])
  const [isProductsLoading, setIsProductsLoading] = useState(true)
  const [transactions, setTransactions] = useState([])
  const [searchQuery, setSearchQuery] = useState('')

  const [cart, setCart] = useState({})
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false)
  const [isSubmittingTx, setIsSubmittingTx] = useState(false)
  const [txError, setTxError] = useState('')
  const [completedTx, setCompletedTx] = useState(null)

  useEffect(() => {
    const unsubStand = subscribeStandProfile((data) => setStandProfile(data))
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
      unsubStand()
      unsubProducts()
      unsubTx()
    }
  }, [])

  const soldQtyByProduct = useMemo(
    () => computeSoldQtyByProduct(transactions),
    [transactions],
  )

  const todayCompletedCount = useMemo(
    () =>
      transactions.filter(
        (tx) => tx.status === 'completed' && isTodayTimestamp(tx.createdAt),
      ).length,
    [transactions],
  )

  const enrichedProducts = useMemo(() => {
    return products.map((product) => {
      const initialStock = Math.max(0, Number(product.initialStock) || 0)
      const soldQty = soldQtyByProduct[product.id] || 0
      const remainingStock = Math.max(0, initialStock - soldQty)
      const inCartQty = Math.min(cart[product.id] || 0, remainingStock)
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
      if (product.inCartQty <= 0) continue
      const sellPrice = Math.max(0, Number(product.sellPrice) || 0)
      list.push({
        productId: product.id,
        productName: product.name || '',
        ownershipType:
          product.ownershipType === 'consignment' ? 'consignment' : 'stand',
        ownerName: product.ownerName || '',
        costPrice: Math.max(0, Number(product.costPrice) || 0),
        sellPrice,
        qty: product.inCartQty,
        subtotal: product.inCartQty * sellPrice,
        availableStock: product.remainingStock,
      })
    }
    return list
  }, [enrichedProducts])

  const totalCartQty = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.qty, 0),
    [cartItems],
  )

  const totalCartAmount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.subtotal, 0),
    [cartItems],
  )

  const handleIncrementCartItem = (productId) => {
    const target = enrichedProducts.find((p) => p.id === productId)
    if (!target || target.remainingStock <= 0) return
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
    <div className="min-h-dvh bg-bg-app pb-28">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-5 pt-5">
        {/* Minimalist Top Bar */}
        <header className="flex h-12 items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackToDashboard}
            className="inline-flex items-center gap-1 rounded-full bg-surface/85 px-3 py-1.5 text-[12px] font-semibold text-text-muted shadow-soft transition hover:text-text-main"
          >
            <span>← Dashboard</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              aria-label="Riwayat Transaksi"
              className="shadow-soft inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[12px] font-semibold text-text-main transition hover:bg-surface-tint"
            >
              <ReceiptText className="h-4 w-4 text-primary-dark" />
              <span>Riwayat</span>
              {todayCompletedCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-on-primary tabular-nums">
                  {todayCompletedCount}
                </span>
              )}
            </button>

            <ConnectionStatusBadge compact />
          </div>
        </header>

        {/* Pill Search Bar */}
        <section aria-label="Pencarian Cepat">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-4 h-4.5 w-4.5 text-text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu atau jajanan..."
              className="shadow-soft w-full rounded-full border border-outline-variant bg-surface py-3 pr-10 pl-11 text-[14px] font-medium text-text-main placeholder:text-text-muted/60 transition focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-3 rounded-full p-1 text-text-muted hover:text-text-main"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>

        {/* Katalog Produk (Grid 2 Kolom + Stepper Langsung di Kartu) */}
        <main className="flex-1">
          {isProductsLoading ? (
            <div className="grid grid-cols-2 gap-3.5">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="rucash-card h-44 animate-pulse bg-surface/80 p-4"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rucash-card flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-tint text-primary-dark">
                <Package className="h-6 w-6" />
              </div>
              <h2 className="text-[15px] font-bold text-text-main">
                {products.length === 0
                  ? 'Belum Ada Produk di Katalog'
                  : 'Produk Tidak Ditemukan'}
              </h2>
              <p className="mt-1 max-w-xs text-[13px] font-medium text-text-muted">
                {products.length === 0
                  ? 'Tambahkan produk terlebih dahulu melalui menu Produk di Dashboard.'
                  : 'Coba kata kunci lain untuk mencari menu.'}
              </p>
              {products.length === 0 && (
                <button
                  type="button"
                  onClick={handleBackToDashboard}
                  className="mt-4 rounded-full bg-primary px-5 py-2.5 text-[13px] font-semibold text-on-primary shadow-soft hover:bg-primary-light"
                >
                  Ke Dashboard
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 items-stretch gap-3.5">
              {filteredProducts.map((product) => {
                const isConsignment = product.ownershipType === 'consignment'
                const isSoldOut = product.remainingStock <= 0
                const isAtMaxStock = product.inCartQty >= product.remainingStock
                const inCart = product.inCartQty > 0

                return (
                  <article
                    key={product.id}
                    className={`flex h-full flex-col justify-between gap-2.5 rounded-[24px] p-4 transition ${
                      isSoldOut
                        ? 'cursor-not-allowed border border-outline-variant bg-bg-app'
                        : inCart
                          ? 'shadow-soft bg-surface ring-2 ring-primary'
                          : 'shadow-soft bg-surface'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          isSoldOut
                            ? 'bg-surface text-text-muted'
                            : isConsignment
                              ? 'bg-surface-lavender text-text-main'
                              : 'bg-surface-tint text-primary-dark'
                        }`}
                      >
                        {isConsignment ? (
                          <Handshake className="h-4 w-4" />
                        ) : (
                          <Store className="h-4 w-4" />
                        )}
                      </span>

                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          isSoldOut
                            ? 'bg-error-surface text-on-error-surface'
                            : 'bg-surface-tint text-primary-dark'
                        }`}
                      >
                        {isSoldOut
                          ? 'Habis'
                          : `Sisa: ${formatNumber(product.remainingStock)}`}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1">
                      <h2
                        className={`line-clamp-2 text-[14px] leading-snug font-bold ${
                          isSoldOut ? 'text-text-muted' : 'text-text-main'
                        }`}
                      >
                        {product.name}
                      </h2>
                      <span
                        className={`text-[17px] font-bold tabular-nums ${
                          isSoldOut ? 'text-text-muted' : 'text-text-main'
                        }`}
                      >
                        {formatRupiah(product.sellPrice)}
                      </span>
                    </div>

                    {/* Direct Card Action: Tambah / Stepper − qty ＋ / Stok Habis */}
                    <div className="pt-1">
                      {isSoldOut ? (
                        <button
                          type="button"
                          disabled
                          className="w-full cursor-not-allowed rounded-full bg-surface/60 py-1.5 text-[12px] font-semibold text-text-muted"
                        >
                          Stok Habis
                        </button>
                      ) : !inCart ? (
                        <button
                          type="button"
                          onClick={() => handleIncrementCartItem(product.id)}
                          className="w-full rounded-full bg-surface-tint py-1.5 text-[12px] font-semibold text-primary-dark transition hover:bg-primary hover:text-on-primary active:scale-95"
                        >
                          ＋ Tambah
                        </button>
                      ) : (
                        <div className="flex items-center justify-between rounded-full bg-bg-app p-1">
                          <button
                            type="button"
                            onClick={() => handleDecrementCartItem(product.id)}
                            aria-label={`Kurangi ${product.name}`}
                            className="shadow-soft flex h-7 w-7 items-center justify-center rounded-full bg-surface text-[15px] font-bold text-text-main transition hover:bg-outline-variant active:scale-95"
                          >
                            −
                          </button>
                          <span className="text-[14px] font-bold text-text-main tabular-nums">
                            {product.inCartQty}
                          </span>
                          <button
                            type="button"
                            disabled={isAtMaxStock}
                            onClick={() => handleIncrementCartItem(product.id)}
                            aria-label={`Tambah ${product.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[15px] font-bold text-on-primary transition hover:bg-primary-light active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            ＋
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </main>
      </div>

      {/* Floating Cart Bar (Dark Charcoal Pill + Lime Bayar Button) */}
      {totalCartQty > 0 && (
        <div className="fixed bottom-4 left-1/2 z-30 w-full max-w-md -translate-x-1/2 px-5">
          <div className="shadow-float flex items-center justify-between gap-4 rounded-full bg-dark-surface p-2 pl-5">
            <div className="flex flex-col">
              <span className="text-[12px] font-semibold text-on-dark-surface/80 tabular-nums">
                {totalCartQty} Item dipilih
              </span>
              <span className="text-[18px] font-bold text-on-dark-surface tabular-nums">
                {formatRupiah(totalCartAmount)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setTxError('')
                setIsPaymentOpen(true)
              }}
              className="rounded-full bg-primary px-5 py-2.5 text-[15px] font-bold text-on-primary transition hover:bg-primary-light active:scale-95"
            >
              Bayar →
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

      {/* Modal Riwayat Transaksi (Edit, Void, Hapus) */}
      {isHistoryOpen && (
        <TransactionHistoryModal
          transactions={transactions}
          products={products}
          standName={standProfile.standName}
          backLabel="← Kasir"
          onlyToday
          onClose={() => setIsHistoryOpen(false)}
        />
      )}

      {/* Dialog Konfirmasi Kosongkan Keranjang */}
      {isLeaveConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-text-main/45 p-5 backdrop-blur-[2px]"
        >
          <div className="rucash-card w-full max-w-sm p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-[18px] font-bold text-text-main">
              Kosongkan Keranjang?
            </h2>
            <p className="mt-1.5 text-[13px] font-medium text-text-muted">
              Masih ada{' '}
              <strong className="text-text-main">{totalCartQty} item</strong> di
              keranjang aktif. Kembali ke Dashboard akan mengosongkan keranjang
              ini.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setIsLeaveConfirmOpen(false)}
                className="flex-1 rounded-full bg-bg-app py-2.5 text-[13px] font-semibold text-text-main"
              >
                Tetap di Kasir
              </button>
              <button
                type="button"
                onClick={handleConfirmLeave}
                className="flex-1 rounded-full bg-primary py-2.5 text-[13px] font-semibold text-on-primary hover:bg-primary-light"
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
