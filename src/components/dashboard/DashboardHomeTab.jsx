import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDownLeft,
  CheckCircle2,
  Clock,
  Coins,
  Download,
  Handshake,
  Package,
  Plus,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { formatTimeWIB } from '../../lib/cashflow'
import { formatNumber, formatRupiah } from '../../lib/format'
import { downloadFilledReportPdf } from '../../lib/pdfFiller'

export default function DashboardHomeTab({
  standProfile,
  transactions,
  report,
  onGoToProducts,
  onGoToReport,
}) {
  const navigate = useNavigate()
  const { touchAdminSession } = useAuth()
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false)
  const [pdfFeedback, setPdfFeedback] = useState('')
  const [pdfError, setPdfError] = useState('')

  const { summary, cashFlow, salesTotals } = report

  const recentCompleted = useMemo(
    () => transactions.filter((tx) => tx.status === 'completed').slice(0, 3),
    [transactions],
  )

  const handleQuickPdfDownload = async () => {
    touchAdminSession(true)
    setIsDownloadingPdf(true)
    setPdfFeedback('')
    setPdfError('')
    try {
      const filename = await downloadFilledReportPdf({ standProfile, report })
      setPdfFeedback(`Berhasil mengunduh ${filename}`)
    } catch (error) {
      setPdfError(error?.message || 'Gagal mengunduh PDF laporan resmi.')
    } finally {
      setIsDownloadingPdf(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* 2 Kartu Utama (Hero) */}
      <section aria-label="Ringkasan Utama" className="grid gap-3 sm:grid-cols-2">
        {/* Saldo Akhir Kas */}
        <div className="rucash-card border border-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#526077]">
              Saldo Akhir Kas (Fisik Laci)
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
              <Coins className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="mt-2.5 text-[28px] leading-tight font-bold tracking-tight text-[#0F172A] tabular-nums">
            {formatRupiah(summary.saldoAkhirKas)}
          </p>
          <p className="mt-1 text-[11px] text-[#526077] tabular-nums">
            Termasuk receh awal {formatRupiah(cashFlow.modalKembalianAwal)}
          </p>
        </div>

        {/* Keuntungan Bersih (Emerald) */}
        <div
          className={`rounded-[24px] border p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] ${
            summary.keuntunganBersih >= 0
              ? 'border-emerald-200/80 bg-[#ECFDF5]'
              : 'border-rose-200 bg-rose-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-[12px] font-semibold ${
                summary.keuntunganBersih >= 0
                  ? 'text-[#065F46]'
                  : 'text-rose-700'
              }`}
            >
              Keuntungan Bersih
            </span>
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-2xl ${
                summary.keuntunganBersih >= 0
                  ? 'bg-emerald-500/15 text-emerald-600'
                  : 'bg-rose-500/15 text-rose-600'
              }`}
            >
              <TrendingUp className="h-4.5 w-4.5" />
            </span>
          </div>
          <p
            className={`mt-2.5 text-[28px] leading-tight font-bold tracking-tight tabular-nums ${
              summary.keuntunganBersih >= 0
                ? 'text-[#065F46]'
                : 'text-rose-700'
            }`}
          >
            {formatRupiah(summary.keuntunganBersih)}
          </p>
          <p
            className={`mt-1 text-[11px] ${
              summary.keuntunganBersih >= 0
                ? 'text-emerald-700/85'
                : 'text-rose-600/90'
            }`}
          >
            Setelah biaya operasional &amp; setoran titipan
          </p>
        </div>
      </section>

      {/* 3 Kartu Metrik Sekunder */}
      <section aria-label="Metrik Sekunder" className="grid grid-cols-3 gap-2.5">
        <div className="rucash-card p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#526077]">
            <ArrowDownLeft className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
            <span className="truncate">Omzet</span>
          </div>
          <p className="mt-1.5 text-[14px] font-bold text-[#0F172A] tabular-nums sm:text-[16px]">
            {formatRupiah(summary.totalPemasukan)}
          </p>
          <p className="mt-0.5 text-[10px] text-[#526077] tabular-nums">
            {report.completedTransactionCount} transaksi
          </p>
        </div>

        <div className="rucash-card p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#526077]">
            <Handshake className="h-3.5 w-3.5 shrink-0 text-[#A855F7]" />
            <span className="truncate">Titipan</span>
          </div>
          <p className="mt-1.5 text-[14px] font-bold text-[#0F172A] tabular-nums sm:text-[16px]">
            {formatRupiah(cashFlow.pembayaranBarangTitipan)}
          </p>
          <p className="mt-0.5 text-[10px] text-[#526077]">Setoran penitip</p>
        </div>

        <div className="rucash-card p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#526077]">
            <Package className="h-3.5 w-3.5 shrink-0 text-[#22C55E]" />
            <span className="truncate">Sisa Stok</span>
          </div>
          <p className="mt-1.5 text-[14px] font-bold text-[#0F172A] tabular-nums sm:text-[16px]">
            {formatNumber(salesTotals.remainingStock)} pcs
          </p>
          <p className="mt-0.5 text-[10px] text-[#526077] tabular-nums">
            Terjual {formatNumber(salesTotals.soldQty)} pcs
          </p>
        </div>
      </section>

      {/* Kartu Pintasan Cepat */}
      <section className="rucash-card space-y-3 p-4 sm:p-5">
        <h2 className="text-[14px] font-semibold text-[#0F172A]">
          Pintasan Cepat
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              touchAdminSession(true)
              onGoToProducts()
            }}
            className="flex items-center justify-center gap-2 rounded-full border border-[#3B82F6]/25 bg-[#EFF6FF] px-4 py-3 text-[12px] font-semibold text-[#3B82F6] transition hover:bg-[#DBEAFE] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className="truncate">Tambah Produk</span>
          </button>

          <button
            type="button"
            disabled={isDownloadingPdf}
            onClick={handleQuickPdfDownload}
            className="flex items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-4 py-3 text-[12px] font-semibold text-white shadow-[0_6px_16px_rgba(59,130,246,0.28)] transition hover:bg-[#2563EB] active:scale-[0.98] disabled:opacity-60"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span className="truncate">
              {isDownloadingPdf ? 'Membuat PDF...' : 'Unduh PDF Resmi'}
            </span>
          </button>
        </div>

        {pdfFeedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl bg-[#F0FDF4] px-3.5 py-2 text-[12px] font-medium text-[#15803D]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
            <span>{pdfFeedback}</span>
          </div>
        )}

        {pdfError && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 px-3.5 py-2 text-[12px] font-medium text-rose-600"
          >
            {pdfError}
          </div>
        )}
      </section>

      {/* Ringkasan 3 Transaksi Terakhir */}
      <section className="rucash-card p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
              <ReceiptText className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">
                Transaksi Terakhir
              </h2>
              <p className="text-[11px] text-[#526077]">
                3 transaksi selesai terbaru
              </p>
            </div>
          </div>

          {recentCompleted.length > 0 && (
            <button
              type="button"
              onClick={() => {
                touchAdminSession(true)
                onGoToReport()
              }}
              className="rounded-full bg-[#F4F7FC] px-3 py-1.5 text-[11px] font-semibold text-[#3B82F6] transition hover:bg-[#EFF6FF]"
            >
              Lihat Laporan
            </button>
          )}
        </div>

        {recentCompleted.length === 0 ? (
          <div className="rounded-2xl bg-[#F4F7FC] px-4 py-6 text-center">
            <p className="text-[13px] font-medium text-[#0F172A]">
              Belum ada transaksi selesai
            </p>
            <p className="mt-0.5 text-[12px] text-[#526077]">
              Tekan tombol Kasir di tengah bawah untuk mulai melayani pembeli.
            </p>
            <button
              type="button"
              onClick={() => navigate('/kasir')}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#3B82F6] px-4 py-2 text-[12px] font-semibold text-white shadow-xs hover:bg-[#2563EB]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Buka Mesin Kasir</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentCompleted.map((tx) => {
              const items = Array.isArray(tx.items) ? tx.items : []
              const summaryText = items
                .map((i) => `${i.qty}× ${i.productName}`)
                .join(', ')

              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#F8FAFC] px-3.5 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                      {summaryText || 'Transaksi Tunai'}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#526077] tabular-nums">
                      <Clock className="h-3 w-3" />
                      <span>{formatTimeWIB(tx.createdAt)}</span>
                      <span>•</span>
                      <span>
                        Kembalian {formatRupiah(tx.changeAmount || 0)}
                      </span>
                    </p>
                  </div>

                  <p className="shrink-0 text-[14px] font-bold text-[#15803D] tabular-nums">
                    +{formatRupiah(tx.totalAmount)}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
