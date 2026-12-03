import { useState } from 'react'
import {
  AlertTriangle,
  ArchiveRestore,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Coins,
  Download,
  FileText,
  Handshake,
  Info,
  PackageOpen,
  Printer,
  Save,
  Store,
  TrendingUp,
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
}) {
  const { touchAdminSession } = useAuth()
  const { salesRows, salesTotals, cashFlow, summary, unsoldByOwner } = report

  const [evalDraft, setEvalDraft] = useState(null)
  const [isSavingEval, setIsSavingEval] = useState(false)
  const [evalMessage, setEvalMessage] = useState('')
  const [evalError, setEvalError] = useState('')

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)
  const [pdfMessage, setPdfMessage] = useState('')
  const [pdfError, setPdfError] = useState('')

  // Double confirmation state untuk Arsipkan & Reset Acara Baru
  const [resetStep, setResetStep] = useState(0) // 0: closed, 1: step 1, 2: step 2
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
      setEvalMessage('Evaluasi akhir acara berhasil disimpan ke Firestore.')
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
      // Unduh arsip JSON otomatis sebelum menghapus data
      downloadBackupJson({ standProfile, products, transactions })
      await resetEventData()
      setEvalDraft(null)
      setResetStep(0)
      setResetConfirmText('')
      setDataActionMessage(
        'Arsip JSON berhasil diunduh dan data acara berhasil direset untuk acara baru.',
      )
    } catch (error) {
      setDataActionError(
        error?.message || 'Gagal mereset data acara. Silakan coba lagi.',
      )
    } finally {
      setIsResetting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Banner Aksi Unduh & Cetak PDF */}
      <div className="rucash-card space-y-3 border border-[#3B82F6]/15 bg-gradient-to-r from-[#EFF6FF] to-white p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#3B82F6] shadow-xs">
              Template Resmi Panitia • A4 Offline-Ready
            </span>
            <h2 className="mt-1.5 text-[16px] font-semibold text-[#0F172A]">
              Laporan Cash Flow Market Day
            </h2>
            <p className="text-[12px] text-[#526077]">
              Terisi otomatis ke template kop resmi SMP &amp; SMA Takwin
              Huffazh.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={handleDownloadFilledPdf}
              className="inline-flex flex-1 shrink-0 items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-5 py-3 text-[13px] font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.28)] transition hover:bg-[#2563EB] active:scale-[0.98] disabled:opacity-60 sm:flex-none"
            >
              <Download className="h-4 w-4" />
              <span>
                {isGeneratingPdf
                  ? 'Membuat PDF...'
                  : 'Unduh PDF Resmi (Terisi)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-3 text-[13px] font-semibold text-[#0F172A] transition hover:bg-[#F4F7FC]"
            >
              <Printer className="h-4 w-4 text-[#526077]" />
              <span>Cetak</span>
            </button>
          </div>
        </div>

        {pdfMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl bg-[#F0FDF4] px-3.5 py-2 text-[12px] font-medium text-[#15803D]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
            <span>{pdfMessage}</span>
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
      </div>

      {/* Ringkasan 4 Angka Kunci */}
      <section aria-label="Ringkasan Keuangan" className="grid grid-cols-2 gap-3">
        <div className="rucash-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#526077]">
              Total Pemasukan
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFF6FF] text-[#3B82F6]">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-[19px] font-bold text-[#0F172A] tabular-nums sm:text-[22px]">
            {formatRupiah(summary.totalPemasukan)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#526077]">
            {report.completedTransactionCount} transaksi selesai
          </p>
        </div>

        <div className="rucash-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#526077]">
              Total Pengeluaran
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-50 text-orange-600">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-[19px] font-bold text-[#0F172A] tabular-nums sm:text-[22px]">
            {formatRupiah(summary.totalPengeluaran)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#526077]">
            Modal + Setoran Titipan
          </p>
        </div>

        <div className="rucash-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#526077]">
              Keuntungan Bersih
            </span>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full ${
                summary.keuntunganBersih >= 0
                  ? 'bg-[#F0FDF4] text-[#22C55E]'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`mt-2 text-[19px] font-bold tabular-nums sm:text-[22px] ${
              summary.keuntunganBersih >= 0
                ? 'text-[#15803D]'
                : 'text-rose-600'
            }`}
          >
            {formatRupiah(summary.keuntunganBersih)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#526077]">
            Tanpa modal kembalian awal
          </p>
        </div>

        <div className="rucash-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#526077]">
              Saldo Akhir Kas
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF5FF] text-[#A855F7]">
              <Coins className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-[19px] font-bold text-[#0F172A] tabular-nums sm:text-[22px]">
            {formatRupiah(summary.saldoAkhirKas)}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-[#526077]">
            Cocokkan uang fisik laci (termasuk receh awal{' '}
            {formatRupiah(cashFlow.modalKembalianAwal)})
          </p>
        </div>
      </section>

      {/* Preview Tabel Rekapitulasi Penjualan */}
      <section className="rucash-card overflow-hidden p-5">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
            <FileText className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#0F172A]">
              Rekapitulasi Penjualan per Produk
            </h3>
            <p className="text-[12px] text-[#526077]">
              Geser ke samping untuk melihat seluruh kolom di layar HP.
            </p>
          </div>
        </div>

        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[640px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F4F7FC] text-[#526077]">
                <th className="rounded-l-xl px-3 py-2.5 text-center font-semibold">
                  No
                </th>
                <th className="px-3 py-2.5 font-semibold">Nama Produk</th>
                <th className="px-3 py-2.5 font-semibold">Pemilik/Penitip</th>
                <th className="px-2.5 py-2.5 text-center font-semibold">
                  Awal
                </th>
                <th className="px-2.5 py-2.5 text-center font-semibold">
                  Terjual
                </th>
                <th className="px-2.5 py-2.5 text-center font-semibold">
                  Sisa
                </th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  Harga Jual
                </th>
                <th className="rounded-r-xl px-3 py-2.5 text-right font-semibold">
                  Total Uang
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {salesRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-6 text-center text-[13px] text-[#526077]"
                  >
                    Belum ada produk atau transaksi untuk direkap.
                  </td>
                </tr>
              ) : (
                salesRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center text-[#526077] tabular-nums">
                      {row.no}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#0F172A]">
                      {row.name}
                    </td>
                    <td className="px-3 py-2.5 text-[#526077]">
                      <span>{row.ownerName}</span>
                      {row.ownershipType === 'consignment' && (
                        <span className="ml-1.5 rounded-full bg-[#FAF5FF] px-2 py-0.5 text-[10px] font-medium text-[#A855F7]">
                          Titipan
                        </span>
                      )}
                    </td>
                    <td className="px-2.5 py-2.5 text-center tabular-nums">
                      {formatNumber(row.initialStock)}
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-semibold text-[#3B82F6] tabular-nums">
                      {formatNumber(row.soldQty)}
                    </td>
                    <td className="px-2.5 py-2.5 text-center tabular-nums">
                      {formatNumber(row.remainingStock)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {formatRupiah(row.sellPrice)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[#0F172A] tabular-nums">
                      {formatRupiah(row.totalSales)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {salesRows.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-[#F8FAFC] font-bold text-[#0F172A]">
                  <td colSpan={3} className="px-3 py-2.5 text-right">
                    TOTAL
                  </td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums">
                    {formatNumber(salesTotals.initialStock)}
                  </td>
                  <td className="px-2.5 py-2.5 text-center text-[#3B82F6] tabular-nums">
                    {formatNumber(salesTotals.soldQty)}
                  </td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums">
                    {formatNumber(salesTotals.remainingStock)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-[#526077]">-</td>
                  <td className="px-3 py-2.5 text-right text-[#15803D] tabular-nums">
                    {formatRupiah(salesTotals.totalSales)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      {/* Preview Tabel Rekapitulasi Cash Flow */}
      <section className="rucash-card p-5">
        <h3 className="mb-3 text-[15px] font-semibold text-[#0F172A]">
          Rekapitulasi Cash Flow
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F4F7FC] text-[#526077]">
                <th className="rounded-l-xl px-3 py-2.5 text-left font-semibold">
                  Uraian
                </th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  Pemasukan
                </th>
                <th className="rounded-r-xl px-3 py-2.5 text-right font-semibold">
                  Pengeluaran
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-3 py-2.5 font-medium text-[#0F172A]">
                  Pendapatan Keseluruhan
                </td>
                <td className="px-3 py-2.5 text-right font-semibold text-[#15803D] tabular-nums">
                  {formatRupiah(cashFlow.pendapatanKeseluruhan)}
                </td>
                <td className="px-3 py-2.5 text-right text-slate-400">-</td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 text-[#0F172A]">Modal Dekorasi</td>
                <td className="px-3 py-2.5 text-right text-slate-400">-</td>
                <td className="px-3 py-2.5 text-right font-medium text-[#0F172A] tabular-nums">
                  {formatRupiah(cashFlow.modalDekorasi)}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 text-[#0F172A]">Modal Jualan</td>
                <td className="px-3 py-2.5 text-right text-slate-400">-</td>
                <td className="px-3 py-2.5 text-right font-medium text-[#0F172A] tabular-nums">
                  {formatRupiah(cashFlow.modalJualan)}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 text-[#0F172A]">
                  Pembayaran Modal Barang Titipan
                </td>
                <td className="px-3 py-2.5 text-right text-slate-400">-</td>
                <td className="px-3 py-2.5 text-right font-medium text-[#A855F7] tabular-nums">
                  {formatRupiah(cashFlow.pembayaranBarangTitipan)}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-[#F8FAFC] font-bold">
                <td className="px-3 py-2.5 text-[#0F172A]">TOTAL</td>
                <td className="px-3 py-2.5 text-right text-[#15803D] tabular-nums">
                  {formatRupiah(summary.totalPemasukan)}
                </td>
                <td className="px-3 py-2.5 text-right text-orange-700 tabular-nums">
                  {formatRupiah(summary.totalPengeluaran)}
                </td>
              </tr>
              <tr className="border-t border-slate-100 bg-[#EFF6FF]/60 text-[12px]">
                <td className="px-3 py-2.5 font-medium text-[#3B82F6]">
                  Catatan Pembagian Keuntungan
                </td>
                <td
                  colSpan={2}
                  className="px-3 py-2.5 text-right font-semibold text-[#0F172A] tabular-nums"
                >
                  {formatRupiah(cashFlow.pembagianKeuntungan)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Daftar Barang Tidak Terjual (Sisa) per Penitip */}
      <section className="rucash-card p-5">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#FAF5FF] text-[#A855F7]">
            <PackageOpen className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#0F172A]">
              Daftar Barang Tidak Terjual (Sisa)
            </h3>
            <p className="text-[12px] text-[#526077]">
              Dikelompokkan per pemilik/penitip untuk pengembalian barang fisik.
            </p>
          </div>
        </div>

        {unsoldByOwner.length === 0 ? (
          <div className="rounded-2xl bg-[#F0FDF4] px-4 py-4 text-center text-[13px] font-medium text-[#15803D]">
            Alhamdulillah, tidak ada barang sisa (seluruh stok terjual habis).
          </div>
        ) : (
          <div className="space-y-3">
            {unsoldByOwner.map((group) => {
              const isConsignment = group.ownershipType === 'consignment'
              return (
                <div
                  key={`${group.ownershipType}-${group.ownerName}`}
                  className="rounded-2xl border border-slate-100 bg-[#F8FAFC] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full ${
                          isConsignment
                            ? 'bg-[#FAF5FF] text-[#A855F7]'
                            : 'bg-[#EFF6FF] text-[#3B82F6]'
                        }`}
                      >
                        {isConsignment ? (
                          <Handshake className="h-3.5 w-3.5" />
                        ) : (
                          <Store className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <span className="text-[14px] font-semibold text-[#0F172A]">
                        {group.ownerName}
                      </span>
                    </div>

                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#526077] tabular-nums shadow-xs">
                      Total Sisa: {formatNumber(group.totalRemainingPcs)} pcs
                    </span>
                  </div>

                  <ul className="mt-2.5 space-y-1 border-t border-slate-200/70 pt-2">
                    {group.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between text-[13px]"
                      >
                        <span className="text-[#0F172A]">{item.name}</span>
                        <span className="font-semibold text-[#526077] tabular-nums">
                          {formatNumber(item.remainingStock)} pcs
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Form Evaluasi Akhir Acara */}
      <form onSubmit={handleSaveEvaluation} className="rucash-card space-y-4 p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#22C55E]">
            <ClipboardList className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#0F172A]">
              Evaluasi Akhir Acara
            </h3>
            <p className="text-[12px] text-[#526077]">
              Tersimpan otomatis di profil stand &amp; tercetak di laporan PDF.
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="profit-distribution"
            className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
          >
            Pembagian Keuntungan (Rp)
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[13px] font-semibold text-[#526077]">
              Rp
            </span>
            <input
              id="profit-distribution"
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
              className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] py-3 pr-4 pl-11 text-[14px] font-semibold text-[#0F172A] tabular-nums placeholder:font-normal placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
            />
          </div>
          <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-[#526077]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
            <span>
              Dicatat sebagai catatan distribusi laba akhir tanpa mengurangi
              nilai Keuntungan Bersih.
            </span>
          </p>
        </div>

        <div>
          <label
            htmlFor="issues-note"
            className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
          >
            Kendala Selama Berjualan
          </label>
          <textarea
            id="issues-note"
            rows={3}
            value={evalForm.issuesNote}
            onChange={(e) => updateEvalField('issuesNote', e.target.value)}
            placeholder="Catat kendala operasional, uang kembalian, stok, dll..."
            className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[13px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="other-notes"
            className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
          >
            Catatan Lainnya
          </label>
          <textarea
            id="other-notes"
            rows={2}
            value={evalForm.otherNotes}
            onChange={(e) => updateEvalField('otherNotes', e.target.value)}
            placeholder="Saran untuk Muslimahpreneur Day berikutnya..."
            className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[13px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
          />
        </div>

        {evalMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl bg-[#F0FDF4] px-4 py-2.5 text-[12px] font-medium text-[#15803D]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
            <span>{evalMessage}</span>
          </div>
        )}

        {evalError && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-600"
          >
            {evalError}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSavingEval}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-6 py-3 text-[13px] font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.28)] transition hover:bg-[#2563EB] disabled:opacity-60 sm:w-auto"
          >
            <Save className="h-4 w-4" />
            <span>{isSavingEval ? 'Menyimpan...' : 'Simpan Evaluasi'}</span>
          </button>
        </div>
      </form>

      {/* Manajemen Data & Siklus Acara */}
      <section className="rucash-card space-y-3 p-5">
        <div>
          <h3 className="text-[15px] font-semibold text-[#0F172A]">
            Manajemen Data &amp; Siklus Acara
          </h3>
          <p className="mt-0.5 text-[12px] text-[#526077]">
            Unduh salinan lokal seluruh data atau arsipkan &amp; bersihkan data
            untuk acara baru.
          </p>
        </div>

        {dataActionMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl bg-[#F0FDF4] px-4 py-2.5 text-[12px] font-medium text-[#15803D]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
            <span>{dataActionMessage}</span>
          </div>
        )}

        {dataActionError && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-600"
          >
            {dataActionError}
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleBackupJson}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0F172A] transition hover:bg-[#F4F7FC] sm:flex-none"
          >
            <Download className="h-4 w-4 text-[#3B82F6]" />
            <span>Backup Data (.json)</span>
          </button>

          <button
            type="button"
            onClick={handleOpenResetDialog}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] font-semibold text-rose-700 transition hover:bg-rose-100 sm:flex-none"
          >
            <ArchiveRestore className="h-4 w-4" />
            <span>Arsipkan &amp; Reset Acara Baru</span>
          </button>
        </div>
      </section>

      {/* Dialog Konfirmasi Ganda: Arsipkan & Reset Acara Baru */}
      {resetStep > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-5 backdrop-blur-xs"
        >
          <div className="rucash-card w-full max-w-md p-6">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <AlertTriangle className="h-6 w-6" />
            </div>

            {resetStep === 1 ? (
              <div className="text-center">
                <h3 className="text-[18px] font-semibold text-[#0F172A]">
                  Arsipkan &amp; Reset Acara Baru?
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[#526077]">
                  Sistem akan otomatis mengunduh file backup{' '}
                  <strong className="text-[#0F172A]">.json</strong> terlebih
                  dahulu, lalu <strong>menghapus seluruh transaksi &amp; produk</strong>{' '}
                  serta mereset angka modal &amp; evaluasi di profil stand.
                </p>

                <div className="mt-5 flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleCloseResetDialog}
                    className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#526077] hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetStep(2)}
                    className="flex-1 rounded-full bg-rose-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-rose-700"
                  >
                    Lanjut Konfirmasi
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <h3 className="text-center text-[18px] font-semibold text-[#0F172A]">
                  Konfirmasi Akhir (Langkah 2/2)
                </h3>
                <p className="mt-2 text-center text-[13px] text-[#526077]">
                  Ketik <strong className="text-rose-600">RESET</strong> di
                  bawah ini untuk mengunduh arsip JSON dan mengosongkan seluruh
                  data acara.
                </p>

                <input
                  type="text"
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  placeholder="Ketik RESET"
                  autoFocus
                  className="mt-4 w-full rounded-2xl border border-rose-200 bg-rose-50/40 px-4 py-3 text-center text-[15px] font-bold tracking-widest text-[#0F172A] uppercase focus:border-rose-500 focus:bg-white focus:ring-4 focus:ring-rose-500/15 focus:outline-none"
                />

                <div className="mt-5 flex gap-2.5">
                  <button
                    type="button"
                    disabled={isResetting}
                    onClick={handleCloseResetDialog}
                    className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#526077] hover:bg-slate-50"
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
                    className="flex-1 rounded-full bg-rose-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {isResetting
                      ? 'Mereset Data...'
                      : 'Unduh & Reset Sekarang'}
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
