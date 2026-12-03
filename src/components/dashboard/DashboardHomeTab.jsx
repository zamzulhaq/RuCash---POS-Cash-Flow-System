import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  Download,
  Plus,
  ReceiptText,
  ShoppingBag,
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
  onOpenHistory,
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
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 pt-1">
        <h1 className="text-[28px] leading-[34px] font-extrabold tracking-tight text-text-main">
          Ringkasan Stand
        </h1>
        <p className="text-[12px] font-medium text-text-muted">
          Muslimahpreneur Day • Pantau kas, laba, dan mutasi secara real-time
        </p>
      </div>

      {/* 2 Kartu Utama (Hero: Lime Saldo Kas & Emerald Keuntungan Bersih) */}
      <section aria-label="Ringkasan Utama" className="grid grid-cols-2 gap-2.5">
        <article className="shadow-soft flex flex-col justify-between gap-2 rounded-[24px] bg-primary p-4 text-on-primary">
          <span className="text-[12px] font-semibold text-on-primary/80">
            Saldo Akhir Kas (Laci)
          </span>
          <p className="text-[20px] leading-tight font-extrabold tabular-nums sm:text-[22px]">
            {formatRupiah(summary.saldoAkhirKas)}
          </p>
          <span className="text-[11px] font-medium text-on-primary/75 tabular-nums">
            Receh awal {formatRupiah(cashFlow.modalKembalianAwal)}
          </span>
        </article>

        <article
          className={`shadow-soft flex flex-col justify-between gap-2 rounded-[24px] p-4 ${
            summary.keuntunganBersih >= 0
              ? 'bg-success-surface text-on-success-surface'
              : 'bg-error-surface text-on-error-surface'
          }`}
        >
          <span className="text-[12px] font-semibold opacity-85">
            Keuntungan Bersih
          </span>
          <p className="text-[20px] leading-tight font-extrabold tabular-nums sm:text-[22px]">
            {formatRupiah(summary.keuntunganBersih)}
          </p>
          <span className="text-[11px] font-medium opacity-80">
            Margin bersih stand
          </span>
        </article>
      </section>

      {/* 3 Kartu Metrik Sekunder */}
      <section aria-label="Metrik Sekunder" className="grid grid-cols-3 gap-2">
        <article className="rucash-card flex flex-col justify-between gap-1 p-3.5">
          <span className="text-[11px] font-semibold text-text-muted">
            Total Omzet
          </span>
          <p className="text-[14px] font-bold text-text-main tabular-nums sm:text-[15px]">
            {formatRupiah(summary.totalPemasukan)}
          </p>
          <span className="text-[10px] font-semibold text-primary-dark tabular-nums">
            {report.completedTransactionCount} transaksi
          </span>
        </article>

        <article className="rucash-card flex flex-col justify-between gap-1 p-3.5">
          <span className="text-[11px] font-semibold text-text-muted">
            Setoran Titipan
          </span>
          <p className="text-[14px] font-bold text-text-main tabular-nums sm:text-[15px]">
            {formatRupiah(cashFlow.pembayaranBarangTitipan)}
          </p>
          <span className="text-[10px] font-medium text-text-muted">
            Hak penitip
          </span>
        </article>

        <article className="rucash-card flex flex-col justify-between gap-1 p-3.5">
          <span className="text-[11px] font-semibold text-text-muted">
            Sisa Stok
          </span>
          <p className="text-[14px] font-bold text-text-main tabular-nums sm:text-[15px]">
            {formatNumber(salesTotals.remainingStock)} pcs
          </p>
          <span className="text-[10px] font-medium text-text-muted tabular-nums">
            Terjual {formatNumber(salesTotals.soldQty)}
          </span>
        </article>
      </section>

      {/* Kartu Pintasan Cepat */}
      <article className="rucash-card flex flex-col gap-3 p-4">
        <h2 className="text-[15px] font-bold text-text-main">Pintasan Cepat</h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              touchAdminSession(true)
              onGoToProducts()
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-surface-tint px-3.5 py-2.5 text-[12px] font-semibold text-primary-dark transition hover:bg-primary hover:text-on-primary"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className="truncate">Tambah Produk</span>
          </button>

          <button
            type="button"
            disabled={isDownloadingPdf}
            onClick={handleQuickPdfDownload}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-dark-surface px-3.5 py-2.5 text-[12px] font-semibold text-on-dark-surface transition hover:opacity-90 disabled:opacity-60"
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
            className="flex items-center gap-2 rounded-[16px] bg-success-surface px-3.5 py-2 text-[12px] font-semibold text-on-success-surface"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
            <span>{pdfFeedback}</span>
          </div>
        )}

        {pdfError && (
          <div
            role="alert"
            className="rounded-[16px] bg-error-surface px-3.5 py-2 text-[12px] font-semibold text-on-error-surface"
          >
            {pdfError}
          </div>
        )}
      </article>

      {/* Ringkasan 3 Transaksi Terakhir */}
      <article className="rucash-card flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-tint text-primary-dark">
              <ReceiptText className="h-4 w-4" />
            </span>
            <h2 className="text-[15px] font-bold text-text-main">
              Mutasi Terbaru
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              touchAdminSession(true)
              onOpenHistory()
            }}
            className="text-[12px] font-semibold text-primary-dark hover:underline"
          >
            Kelola Riwayat →
          </button>
        </div>

        {recentCompleted.length === 0 ? (
          <div className="rounded-[16px] bg-bg-app px-4 py-5 text-center">
            <p className="text-[13px] font-semibold text-text-main">
              Belum ada transaksi selesai
            </p>
            <p className="mt-0.5 text-[12px] font-medium text-text-muted">
              Ketuk tombol Kasir di tengah bawah untuk mulai berjualan.
            </p>
            <button
              type="button"
              onClick={() => navigate('/kasir')}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12px] font-semibold text-on-primary transition hover:bg-primary-light"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Buka Mesin Kasir</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-outline-variant">
            {recentCompleted.map((tx) => {
              const items = Array.isArray(tx.items) ? tx.items : []
              const summaryText = items
                .map((i) => `${i.qty}× ${i.productName}`)
                .join(', ')

              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-text-main">
                      {summaryText || 'Transaksi Tunai'}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-text-muted tabular-nums">
                      <Clock className="h-3 w-3" />
                      <span>{formatTimeWIB(tx.createdAt)} WIB</span>
                      <span>•</span>
                      <span>
                        Kembalian {formatRupiah(tx.changeAmount || 0)}
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 text-[14px] font-bold text-primary-dark tabular-nums">
                    +{formatRupiah(tx.totalAmount)}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </article>
    </div>
  )
}
