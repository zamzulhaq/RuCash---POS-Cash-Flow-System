import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  History,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react'
import ConnectionStatusBadge from '../components/ConnectionStatusBadge'

const PLACEHOLDER_PRODUCTS = [
  {
    id: 'sample-1',
    name: 'Es Susu Kurma',
    owner: 'Milik Stand',
    price: 10000,
    stock: 24,
  },
  {
    id: 'sample-2',
    name: 'Risoles Mayo',
    owner: 'Titipan',
    price: 5000,
    stock: 15,
  },
  {
    id: 'sample-3',
    name: 'Puding Cokelat',
    owner: 'Milik Stand',
    price: 7000,
    stock: 12,
  },
  {
    id: 'sample-4',
    name: 'Brownies Mini',
    owner: 'Titipan',
    price: 8000,
    stock: 0,
  },
]

function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export default function KasirPage() {
  const navigate = useNavigate()
  const [showHistoryNotice, setShowHistoryNotice] = useState(false)

  return (
    <div className="min-h-dvh bg-[#F4F7FC] pb-28">
      {/* Minimalist Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/85 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7FC] px-3.5 py-2 text-[12px] font-semibold text-[#0F172A] transition hover:bg-[#EFF6FF] hover:text-[#3B82F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </button>

          <div className="flex items-center gap-2">
            <ConnectionStatusBadge compact />
            <button
              type="button"
              onClick={() => setShowHistoryNotice((prev) => !prev)}
              aria-label="Riwayat Transaksi"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFF6FF] text-[#3B82F6] transition hover:bg-[#DBEAFE]"
            >
              <History className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {/* Status Mode Kasir Bebas Timeout */}
        <div className="rucash-card flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#22C55E]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-[15px] font-semibold text-[#0F172A]">
                Mode Kasir Aktif (Tanpa Timeout)
              </h1>
              <p className="text-[12px] text-[#526077]">
                Bebas melayani pembeli selama sesi kasir terbuka.
              </p>
            </div>
          </div>
          <span className="hidden rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-medium text-[#3B82F6] sm:inline-flex">
            Placeholder Fase 1
          </span>
        </div>

        {showHistoryNotice && (
          <div className="rounded-2xl border border-[#3B82F6]/20 bg-[#EFF6FF] px-4 py-3 text-[12px] text-[#1E40AF]">
            Modal Riwayat &amp; Void Transaksi akan diimplementasikan pada fase
            Mesin Kasir.
          </div>
        )}

        {/* 2-Column Product Grid Placeholder */}
        <section aria-label="Katalog Produk Placeholder">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-[16px] font-medium text-[#0F172A]">
              Katalog Produk (Preview)
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#526077]">
              <Sparkles className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>100% Tunai</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {PLACEHOLDER_PRODUCTS.map((item) => {
              const isOutOfStock = item.stock === 0
              return (
                <div
                  key={item.id}
                  className={`rucash-card flex flex-col justify-between p-4 transition ${
                    isOutOfStock ? 'opacity-55' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                          item.owner === 'Milik Stand'
                            ? 'bg-[#EFF6FF] text-[#3B82F6]'
                            : 'bg-[#FAF5FF] text-[#A855F7]'
                        }`}
                      >
                        {item.owner}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                          isOutOfStock
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-[#F0FDF4] text-[#15803D]'
                        }`}
                      >
                        {isOutOfStock ? 'Habis' : `Stok ${item.stock}`}
                      </span>
                    </div>

                    <h3 className="mt-3 text-[14px] font-semibold text-[#0F172A]">
                      {item.name}
                    </h3>
                  </div>

                  <p className="mt-3 text-[16px] font-bold text-[#3B82F6] tabular-nums">
                    {formatRupiah(item.price)}
                  </p>
                </div>
              )
            })}
          </div>
        </section>
      </main>

      {/* Floating Cart Bar Placeholder */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
        <div className="pointer-events-auto flex w-full max-w-2xl items-center justify-between rounded-full bg-[#0F172A] px-5 py-3 text-white shadow-[0_14px_32px_rgba(15,23,42,0.28)]">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
              <ShoppingBag className="h-4 w-4 text-[#93C5FD]" />
            </span>
            <div>
              <p className="text-[11px] text-slate-300">0 item di keranjang</p>
              <p className="text-[15px] font-bold tabular-nums">Rp 0</p>
            </div>
          </div>

          <button
            type="button"
            disabled
            className="rounded-full bg-[#3B82F6] px-5 py-2 text-[13px] font-semibold text-white opacity-60"
          >
            Bayar
          </button>
        </div>
      </div>
    </div>
  )
}
