import { useState } from 'react'
import {
  CheckCircle2,
  Coins,
  Info,
  Save,
  Store,
  UserCheck,
  Wallet,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { saveStandProfile } from '../../lib/firestoreService'
import {
  formatNumber,
  formatRupiah,
  parseNumericInput,
} from '../../lib/format'

function CurrencyInput({ id, label, value, onChange, helperText, accent }) {
  const displayValue = value > 0 ? formatNumber(value) : ''

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
      >
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[13px] font-semibold text-[#526077]">
          Rp
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={displayValue}
          onChange={(e) => onChange(parseNumericInput(e.target.value))}
          placeholder="0"
          className={`w-full rounded-2xl border bg-[#F8FAFC] py-3 pr-4 pl-11 text-[14px] font-semibold text-[#0F172A] tabular-nums placeholder:font-normal placeholder:text-slate-400 transition focus:bg-white focus:ring-4 focus:outline-none ${
            accent === 'green'
              ? 'border-emerald-200 focus:border-[#22C55E] focus:ring-[#22C55E]/15'
              : 'border-slate-200 focus:border-[#3B82F6] focus:ring-[#3B82F6]/15'
          }`}
        />
      </div>
      {helperText && (
        <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-[#526077]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
          <span>{helperText}</span>
        </p>
      )}
    </div>
  )
}

export default function StandSetupTab({
  standProfile,
  isLoading,
  submitLabel = 'Simpan Pengaturan Stand',
  requireIdentity = false,
  onSaved,
}) {
  const { touchAdminSession } = useAuth()
  const [draft, setDraft] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')

  const form = draft ?? standProfile

  const updateField = (field, value) => {
    setDraft((prev) => ({
      ...(prev ?? standProfile),
      [field]: value,
    }))
    if (saveMessage) setSaveMessage('')
    if (saveError) setSaveError('')
  }

  const totalOperationalCost =
    (Number(form.decorCost) || 0) + (Number(form.salesCapital) || 0)
  const initialChangeFund = Number(form.initialChangeFund) || 0

  const handleSubmit = async (event) => {
    event.preventDefault()
    touchAdminSession(true)

    if (requireIdentity) {
      if (!(form.standName || '').trim()) {
        setSaveError('Nama Stand wajib diisi sebelum masuk ke Dashboard.')
        return
      }
      if (!(form.pjName || form.picName || '').trim()) {
        setSaveError(
          'Nama Penanggung Jawab (PJ) wajib diisi sebelum masuk ke Dashboard.',
        )
        return
      }
    }

    setIsSaving(true)
    setSaveError('')
    setSaveMessage('')

    try {
      const saved = await saveStandProfile(form)
      setDraft(null)
      setSaveMessage(
        'Setup stand & modal berhasil disimpan (tersinkron otomatis dengan Firestore).',
      )
      if (onSaved) {
        onSaved(saved)
      }
    } catch (error) {
      setSaveError(
        error?.message || 'Gagal menyimpan setup stand. Silakan coba lagi.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="rucash-card animate-pulse space-y-4 p-6">
        <div className="h-5 w-40 rounded-full bg-slate-200" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-12 rounded-2xl bg-slate-100" />
          <div className="h-12 rounded-2xl bg-slate-100" />
          <div className="h-12 rounded-2xl bg-slate-100" />
          <div className="h-12 rounded-2xl bg-slate-100" />
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Card 1: Identitas Stand */}
      <section className="rucash-card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-[16px] font-semibold text-[#0F172A]">
              Identitas Stand
            </h2>
            <p className="text-[12px] text-[#526077]">
              Tampil pada kop laporan Cash Flow &amp; kepemilikan produk stand.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="standName"
              className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
            >
              Nama Stand
            </label>
            <input
              id="standName"
              type="text"
              value={form.standName || ''}
              onChange={(e) => updateField('standName', e.target.value)}
              placeholder="Contoh: Stand Ruhana"
              className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[14px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="className"
              className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
            >
              Kelas
            </label>
            <input
              id="className"
              type="text"
              value={form.className || ''}
              onChange={(e) => updateField('className', e.target.value)}
              placeholder="Contoh: XI SMA Banat"
              className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[14px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="pjName"
              className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#0F172A]"
            >
              <UserCheck className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Penanggung Jawab (PJ)</span>
            </label>
            <input
              id="pjName"
              type="text"
              value={form.pjName || form.picName || ''}
              onChange={(e) => updateField('pjName', e.target.value)}
              placeholder="Nama lengkap PJ Stand"
              className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[14px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="cashierName"
              className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#0F172A]"
            >
              <UserCheck className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>Petugas Kasir</span>
            </label>
            <input
              id="cashierName"
              type="text"
              value={form.cashierName || ''}
              onChange={(e) => updateField('cashierName', e.target.value)}
              placeholder="Nama petugas kasir"
              className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[14px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Card 2: Modal Kembalian & Biaya Operasional */}
      <section className="rucash-card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#22C55E]">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-[16px] font-semibold text-[#0F172A]">
              Modal Kembalian &amp; Biaya Operasional
            </h2>
            <p className="text-[12px] text-[#526077]">
              Digunakan untuk perhitungan Saldo Akhir Kas &amp; Keuntungan
              Bersih.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <CurrencyInput
            id="initialChangeFund"
            label="Modal Kembalian Awal (Uang Receh di Laci)"
            value={initialChangeFund}
            onChange={(val) => updateField('initialChangeFund', val)}
            accent="green"
            helperText="Menambah Saldo Akhir Kas fisik di laci kasir, namun TIDAK dihitung sebagai Pendapatan atau Keuntungan."
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <CurrencyInput
              id="decorCost"
              label="Modal Dekorasi"
              value={Number(form.decorCost) || 0}
              onChange={(val) => updateField('decorCost', val)}
            />

            <CurrencyInput
              id="salesCapital"
              label="Modal Jualan"
              value={Number(form.salesCapital) || 0}
              onChange={(val) => updateField('salesCapital', val)}
            />
          </div>
        </div>

        {/* Ringkasan Modal */}
        <div className="mt-5 grid gap-3 rounded-2xl bg-[#F4F7FC] p-4 sm:grid-cols-2">
          <div className="flex items-center justify-between sm:block">
            <span className="flex items-center gap-1.5 text-[12px] text-[#526077]">
              <Wallet className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Total Biaya Operasional</span>
            </span>
            <p className="mt-0.5 text-[18px] font-bold text-[#0F172A] tabular-nums">
              {formatRupiah(totalOperationalCost)}
            </p>
          </div>

          <div className="flex items-center justify-between sm:block">
            <span className="flex items-center gap-1.5 text-[12px] text-[#526077]">
              <Coins className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>Uang Receh Laci Awal</span>
            </span>
            <p className="mt-0.5 text-[18px] font-bold text-[#15803D] tabular-nums">
              {formatRupiah(initialChangeFund)}
            </p>
          </div>
        </div>
      </section>

      {/* Feedback Banner */}
      {saveMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[#22C55E]/25 bg-[#F0FDF4] px-4 py-3 text-[13px] font-medium text-[#15803D]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
          <span>{saveMessage}</span>
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-600"
        >
          {saveError}
        </div>
      )}

      {/* Submit Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-6 py-3.5 text-[14px] font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.28)] transition hover:bg-[#2563EB] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <Save className="h-4 w-4" />
          <span>{isSaving ? 'Menyimpan...' : submitLabel}</span>
        </button>
      </div>
    </form>
  )
}
