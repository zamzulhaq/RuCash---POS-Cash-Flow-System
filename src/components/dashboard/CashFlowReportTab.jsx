import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArchiveRestore,
  CheckCircle2,
  ChevronRight,
  Download,
  Printer,
  ReceiptText,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { downloadBackupJson } from '../../lib/cashflow'
import { resetEventData, saveStandEvaluation } from '../../lib/firestoreService'
import {
  formatNumber,
  formatRupiah,
  parseNumericInput,
} from '../../lib/format'
import { downloadFilledReportPdf } from '../../lib/pdfFiller'

export default function CashFlowReportTab({
  standProfile,
  products,
  transactions,
  report,
  onOpenHistory,
}) {
  const navigate = useNavigate()
  const { touchAdminSession } = useAuth()
  const { salesRows, salesTotals, cashFlow, summary, unsoldByOwner } = report

  const [evalDraft, setEvalDraft] = useState(null)
  const [isSavingEval, setIsSavingEval] = useState(false)
  const [evalMessage, setEvalMessage] = useState('')
  const [evalError, setEvalError] = useState('')

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)
  const [pdfMessage, setPdfMessage] = useState('')
  const [pdfError, setPdfError] = useState('')

  const [resetStep, setResetStep] = useState(0)
  const [resetConfirmText, setResetConfirmText] = useState('')
  const [isResetting, setIsResetting] = useState(false)
  const [dataActionMessage, setDataActionMessage] = useState('')
  const [dataActionError, setDataActionError] = useState('')

  const evalForm = evalDraft ?? {
    profitDistributionAmount:
      Number(standProfile.profitDistributionAmount) || 0,
    issuesNote: standProfile.issuesNote || '',
    otherNotes: standProfile.otherNotes || '',
  }

  const updateEvalField = (field, value) => {
    setEvalDraft((prev) => ({
      ...(prev ?? evalForm),
      [field]: value,
    }))
    if (evalMessage) setEvalMessage('')
    if (evalError) setEvalError('')
  }

  const handleSaveEvaluation = async (event) => {
    event.preventDefault()
    touchAdminSession(true)
    setIsSavingEval(true)
    setEvalMessage('')
    setEvalError('')

    try {
      await saveStandEvaluation(evalForm)
      setEvalDraft(null)
      setEvalMessage('Evaluasi akhir acara berhasil disimpan.')
    } catch (error) {
      setEvalError(
        error?.message || 'Gagal menyimpan evaluasi. Silakan coba lagi.',
      )
    } finally {
      setIsSavingEval(false)
    }
  }

  const handleDownloadFilledPdf = async () => {
    touchAdminSession(true)
    setIsGeneratingPdf(true)
    setPdfMessage('')
    setPdfError('')
    try {
      const filename = await downloadFilledReportPdf({ standProfile, report })
      setPdfMessage(`Berhasil mengunduh ${filename}`)
    } catch (error) {
      setPdfError(
        error?.message || 'Gagal membuat PDF resmi. Silakan coba lagi.',
      )
    } finally {
      setIsGeneratingPdf(false)
    }
  }

  const handlePrintPdf = () => {
    touchAdminSession(true)
    window.print()
  }

  const handleBackupJson = () => {
    touchAdminSession(true)
    downloadBackupJson({ standProfile, products, transactions })
    setDataActionError('')
    setDataActionMessage('File backup (.json) berhasil diunduh ke perangkat.')
  }

  const handleOpenResetDialog = () => {
    touchAdminSession(true)
    setResetConfirmText('')
    setDataActionError('')
    setResetStep(1)
  }

  const handleCloseResetDialog = () => {
    if (isResetting) return
    setResetStep(0)
    setResetConfirmText('')
  }

  const handleExecuteArchiveReset = async () => {
    if (resetConfirmText.trim().toUpperCase() !== 'RESET' || isResetting) return
    touchAdminSession(true)
    setIsResetting(true)
    setDataActionError('')
    setDataActionMessage('')

    try {
      downloadBackupJson({ standProfile, products, transactions })
      await resetEventData()
      setEvalDraft(null)
      setResetStep(0)
      setResetConfirmText('')
      navigate('/setup', { replace: true })
    } catch (error) {
      setDataActionError(
        error?.message || 'Gagal mereset data acara. Silakan coba lagi.',
      )
    } finally {
      setIsResetting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 pt-1">
        <h1 className="text-[28px] leading-[34px] font-extrabold tracking-tight text-text-main">
          Laporan &amp; Cash Flow
        </h1>
        <p className="text-[12px] font-medium text-text-muted">
          Rekapitulasi penjualan, barang sisa, dan cetak PDF resmi
        </p>
      </div>

      {/* Shortcut ke Riwayat Mutasi Transaksi */}
      <button
        type="button"
        onClick={() => {
          touchAdminSession(true)
          if (onOpenHistory) onOpenHistory()
        }}
        className="rucash-card flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-surface-tint"
      >
        <span className="inline-flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary-dark">
            <ReceiptText className="h-4.5 w-4.5" />
          </span>
          <span className="flex flex-col">
            <span className="text-[15px] font-bold text-text-main">
              Riwayat Transaksi
            </span>
            <span className="text-[12px] font-medium text-text-muted">
              Lihat, edit, void, atau hapus transaksi
            </span>
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-text-muted" />
      </button>

      {/* Section 1: Ringkasan 4 Angka Akhir (Bento Grid 2x2) */}
      <div className="grid grid-cols-2 items-stretch gap-2.5">
        <article className="rucash-card flex flex-col gap-1 p-4">
          <span className="text-[12px] font-semibold text-text-muted">
            Total Pemasukan
          </span>
          <span className="text-[18px] font-bold text-text-main tabular-nums">
            {formatRupiah(summary.totalPemasukan)}
          </span>
        </article>

        <article className="rucash-card flex flex-col gap-1 p-4">
          <span className="text-[12px] font-semibold text-text-muted">
            Total Pengeluaran
          </span>
          <span className="text-[18px] font-bold text-text-main tabular-nums">
            {formatRupiah(summary.totalPengeluaran)}
          </span>
        </article>

        <article
          className={`shadow-soft flex flex-col gap-1 rounded-[24px] p-4 ${
            summary.keuntunganBersih >= 0
              ? 'bg-success-surface text-on-success-surface'
              : 'bg-error-surface text-on-error-surface'
          }`}
        >
          <span className="text-[12px] font-semibold opacity-85">
            Keuntungan Bersih
          </span>
          <span className="text-[18px] font-bold tabular-nums">
            {formatRupiah(summary.keuntunganBersih)}
          </span>
        </article>

        <article className="shadow-soft flex flex-col gap-1 rounded-[24px] bg-primary p-4 text-on-primary">
          <span className="text-[12px] font-semibold text-on-primary/80">
            Saldo Akhir Kas
          </span>
          <span className="text-[18px] font-bold tabular-nums">
            {formatRupiah(summary.saldoAkhirKas)}
          </span>
          <span className="text-[10px] font-medium text-on-primary/75 tabular-nums">
            Receh awal {formatRupiah(cashFlow.modalKembalianAwal)}
          </span>
        </article>
      </div>

      {/* Section 2: Tabel Rekapitulasi Penjualan */}
      <article className="rucash-card flex flex-col gap-2.5 overflow-x-auto p-4">
        <h2 className="text-[15px] font-bold text-text-main">
          Tabel Rekapitulasi Penjualan
        </h2>
        <table className="w-full min-w-[480px] border-collapse text-left">
          <thead>
            <tr className="border-b border-outline-variant text-[12px] font-semibold text-text-muted">
              <th className="py-2 pr-2">No</th>
              <th className="py-2 pr-2">Produk</th>
              <th className="py-2 pr-2">Pemilik/Penitip</th>
              <th className="py-2 pr-2 text-right">Awal</th>
              <th className="py-2 pr-2 text-right">Terjual</th>
              <th className="py-2 pr-2 text-right">Sisa</th>
              <th className="py-2 pr-2 text-right">Harga</th>
              <th className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant text-[12px] font-medium tabular-nums">
            {salesRows.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="py-5 text-center text-[13px] text-text-muted"
                >
                  Belum ada data produk atau transaksi.
                </td>
              </tr>
            ) : (
              salesRows.map((row) => (
                <tr key={row.id}>
                  <td className="py-2 pr-2 text-text-muted">{row.no}</td>
                  <td className="py-2 pr-2 font-semibold text-text-main">
                    {row.name}
                  </td>
                  <td className="py-2 pr-2 text-text-muted">{row.ownerName}</td>
                  <td className="py-2 pr-2 text-right">
                    {formatNumber(row.initialStock)}
                  </td>
                  <td className="py-2 pr-2 text-right font-bold text-primary-dark">
                    {formatNumber(row.soldQty)}
                  </td>
                  <td className="py-2 pr-2 text-right">
                    {formatNumber(row.remainingStock)}
                  </td>
                  <td className="py-2 pr-2 text-right">
                    {formatNumber(row.sellPrice)}
                  </td>
                  <td className="py-2 text-right font-bold text-text-main">
                    {formatNumber(row.totalSales)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {salesRows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-outline text-[12px] font-bold text-text-main tabular-nums">
                <td colSpan={3} className="py-2 pr-2 text-right">
                  TOTAL
                </td>
                <td className="py-2 pr-2 text-right">
                  {formatNumber(salesTotals.initialStock)}
                </td>
                <td className="py-2 pr-2 text-right text-primary-dark">
                  {formatNumber(salesTotals.soldQty)}
                </td>
                <td className="py-2 pr-2 text-right">
                  {formatNumber(salesTotals.remainingStock)}
                </td>
                <td className="py-2 pr-2 text-right">-</td>
                <td className="py-2 text-right">
                  {formatNumber(salesTotals.totalSales)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </article>

      {/* Section 3: Rekapitulasi Cash Flow */}
      <article className="rucash-card flex flex-col gap-2 p-4">
        <h2 className="text-[15px] font-bold text-text-main">
          Rekapitulasi Cash Flow
        </h2>
        <div className="flex flex-col divide-y divide-outline-variant text-[13px] font-medium tabular-nums">
          <div className="flex justify-between py-2">
            <span>Pendapatan Keseluruhan</span>
            <span className="font-bold text-text-main">
              {formatRupiah(cashFlow.pendapatanKeseluruhan)}
            </span>
          </div>
          <div className="flex justify-between py-2 text-text-muted">
            <span>Modal Dekorasi</span>
            <span>- {formatRupiah(cashFlow.modalDekorasi)}</span>
          </div>
          <div className="flex justify-between py-2 text-text-muted">
            <span>Modal Jualan</span>
            <span>- {formatRupiah(cashFlow.modalJualan)}</span>
          </div>
          <div className="flex justify-between py-2 text-text-muted">
            <span>Pembayaran Modal Barang Titipan</span>
            <span>- {formatRupiah(cashFlow.pembayaranBarangTitipan)}</span>
          </div>
          <div className="flex justify-between py-2 font-bold text-on-success-surface">
            <span>Total Keuntungan Bersih</span>
            <span>{formatRupiah(summary.keuntunganBersih)}</span>
          </div>
          <div className="flex justify-between py-2 text-[12px] text-primary-dark">
            <span>Catatan Pembagian Keuntungan</span>
            <span className="font-bold">
              {formatRupiah(cashFlow.pembagianKeuntungan)}
            </span>
          </div>
        </div>
      </article>

      {/* Section 4: Daftar Barang Sisa */}
      <article className="rucash-card flex flex-col gap-2.5 p-4">
        <h2 className="text-[15px] font-bold text-text-main">
          Daftar Barang Sisa (Belum Terjual)
        </h2>

        {unsoldByOwner.length === 0 ? (
          <div className="rounded-[16px] bg-success-surface px-4 py-3 text-center text-[13px] font-semibold text-on-success-surface">
            Alhamdulillah, seluruh stok terjual habis!
          </div>
        ) : (
          unsoldByOwner.map((group) => (
            <div
              key={`${group.ownershipType}-${group.ownerName}`}
              className="flex flex-col gap-1.5 rounded-[16px] bg-bg-app p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-primary-dark">
                  {group.ownershipType === 'consignment'
                    ? `Penitip: ${group.ownerName}`
                    : `Stand: ${group.ownerName}`}
                </span>
                <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-bold text-text-muted tabular-nums">
                  {formatNumber(group.totalRemainingPcs)} pcs
                </span>
              </div>
              {group.items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between text-[12px] font-medium"
                >
                  <span className="text-text-main">{item.name}</span>
                  <span className="font-bold text-text-main tabular-nums">
                    Sisa: {formatNumber(item.remainingStock)} pcs
                  </span>
                </div>
              ))}
            </div>
          ))
        )}
      </article>

      {/* Section 5: Form Evaluasi Akhir Acara */}
      <form
        onSubmit={handleSaveEvaluation}
        className="rucash-card flex flex-col gap-3 p-4"
      >
        <h2 className="text-[15px] font-bold text-text-main">
          Form Evaluasi Akhir Acara
        </h2>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-text-muted">
            Pembagian Keuntungan (Catatan Distribusi)
          </span>
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3.5 text-[13px] font-semibold text-text-muted">
              Rp
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={
                evalForm.profitDistributionAmount > 0
                  ? formatNumber(evalForm.profitDistributionAmount)
                  : ''
              }
              onChange={(e) =>
                updateEvalField(
                  'profitDistributionAmount',
                  parseNumericInput(e.target.value),
                )
              }
              placeholder="0"
              className="w-full rounded-[16px] border border-outline-variant bg-bg-app py-2 pr-3 pl-10 text-[14px] font-bold text-text-main tabular-nums focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-text-muted">
            Kendala Selama Berjualan
          </span>
          <textarea
            rows={2}
            value={evalForm.issuesNote}
            onChange={(e) => updateEvalField('issuesNote', e.target.value)}
            placeholder="Contoh: Uang receh sempat menipis di jam istirahat..."
            className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3 py-2 text-[13px] font-medium text-text-main focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-text-muted">
            Catatan Lainnya
          </span>
          <textarea
            rows={2}
            value={evalForm.otherNotes}
            onChange={(e) => updateEvalField('otherNotes', e.target.value)}
            placeholder="Catatan tambahan untuk acara berikutnya..."
            className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3 py-2 text-[13px] font-medium text-text-main focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </label>

        {evalMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[16px] bg-success-surface px-3.5 py-2 text-[12px] font-semibold text-on-success-surface"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
            <span>{evalMessage}</span>
          </div>
        )}

        {evalError && (
          <div
            role="alert"
            className="rounded-[16px] bg-error-surface px-3.5 py-2 text-[12px] font-semibold text-on-error-surface"
          >
            {evalError}
          </div>
        )}

        <button
          type="submit"
          disabled={isSavingEval}
          className="w-full rounded-full bg-primary py-2.5 text-[14px] font-semibold text-on-primary transition hover:bg-primary-light disabled:opacity-60"
        >
          {isSavingEval ? 'Menyimpan...' : 'Simpan Evaluasi'}
        </button>
      </form>

      {/* Section 6: Aksi Dokumen & Reset */}
      <div className="flex flex-col gap-2.5">
        <div className="flex gap-2">
          <button
            type="button"
            disabled={isGeneratingPdf}
            onClick={handleDownloadFilledPdf}
            className="shadow-soft inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-dark-surface py-3.5 text-[14px] font-semibold text-on-dark-surface transition hover:opacity-90 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            <span>
              {isGeneratingPdf ? 'Membuat PDF...' : 'Unduh PDF Resmi (Terisi)'}
            </span>
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            aria-label="Pratinjau Cetak"
            className="shadow-soft inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface px-4 py-3.5 text-[13px] font-semibold text-text-main transition hover:bg-surface-tint"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak</span>
          </button>
        </div>

        <p className="text-center text-[12px] font-medium text-text-muted">
          Format A4 resmi kop SMP &amp; SMA Takwin Huffazh + 3 kolom tanda
          tangan.
        </p>

        {pdfMessage && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 rounded-[16px] bg-success-surface px-3.5 py-2 text-[12px] font-semibold text-on-success-surface"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
            <span>{pdfMessage}</span>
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

        {dataActionMessage && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 rounded-[16px] bg-success-surface px-3.5 py-2 text-[12px] font-semibold text-on-success-surface"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
            <span>{dataActionMessage}</span>
          </div>
        )}

        {dataActionError && (
          <div
            role="alert"
            className="rounded-[16px] bg-error-surface px-3.5 py-2 text-[12px] font-semibold text-on-error-surface"
          >
            {dataActionError}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleBackupJson}
            className="rounded-full border border-outline-variant bg-surface py-2.5 text-[12px] font-semibold text-text-main transition hover:bg-surface-tint"
          >
            Backup Data (.json)
          </button>
          <button
            type="button"
            onClick={handleOpenResetDialog}
            className="inline-flex items-center justify-center gap-1 rounded-full bg-error-surface py-2.5 text-[12px] font-semibold text-on-error-surface transition hover:opacity-85"
          >
            <ArchiveRestore className="h-3.5 w-3.5" />
            <span>Arsipkan &amp; Reset</span>
          </button>
        </div>
      </div>

      <p className="pt-2 text-center text-[12px] font-semibold text-text-muted">
        © 2026 RuCash • Developed by Azzam Khalifatulhaq
      </p>

      {/* Dialog Konfirmasi Ganda Reset Acara */}
      {resetStep > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-text-main/45 p-5 backdrop-blur-[2px]"
        >
          <div className="rucash-card w-full max-w-md p-6">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-error-surface text-on-error-surface">
              <AlertTriangle className="h-6 w-6" />
            </div>

            {resetStep === 1 ? (
              <div className="text-center">
                <h3 className="text-[18px] font-bold text-text-main">
                  Arsipkan &amp; Reset Acara Baru?
                </h3>
                <p className="mt-2 text-[13px] font-medium text-text-muted">
                  Sistem akan otomatis mengunduh file backup{' '}
                  <strong className="text-text-main">.json</strong> terlebih
                  dahulu, lalu menghapus seluruh transaksi, produk, serta
                  mereset identitas stand, modal &amp; evaluasi kembali ke awal
                  (<strong className="text-text-main">/setup</strong>).
                </p>

                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    onClick={handleCloseResetDialog}
                    className="flex-1 rounded-full bg-bg-app py-2.5 text-[13px] font-semibold text-text-main"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetStep(2)}
                    className="flex-1 rounded-full bg-error py-2.5 text-[13px] font-semibold text-on-error"
                  >
                    Lanjut Konfirmasi
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <h3 className="text-center text-[18px] font-bold text-text-main">
                  Konfirmasi Akhir (Langkah 2/2)
                </h3>
                <p className="mt-2 text-center text-[13px] font-medium text-text-muted">
                  Ketik <strong className="text-error">RESET</strong> di bawah
                  ini untuk mengunduh arsip JSON dan mengosongkan data acara.
                </p>

                <input
                  type="text"
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  placeholder="Ketik RESET"
                  autoFocus
                  className="mt-4 w-full rounded-[16px] border border-outline-variant bg-bg-app px-4 py-3 text-center text-[15px] font-bold tracking-widest text-text-main uppercase focus:border-error focus:ring-2 focus:ring-error/25 focus:outline-none"
                />

                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    disabled={isResetting}
                    onClick={handleCloseResetDialog}
                    className="flex-1 rounded-full bg-bg-app py-2.5 text-[13px] font-semibold text-text-main"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={
                      resetConfirmText.trim().toUpperCase() !== 'RESET' ||
                      isResetting
                    }
                    onClick={handleExecuteArchiveReset}
                    className="flex-1 rounded-full bg-error py-2.5 text-[13px] font-semibold text-on-error disabled:opacity-45"
                  >
                    {isResetting ? 'Mereset...' : 'Unduh & Reset'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
