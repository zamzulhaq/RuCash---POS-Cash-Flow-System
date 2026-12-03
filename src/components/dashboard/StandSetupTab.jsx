import { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  PiggyBank,
  Save,
  Store,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { saveStandProfile } from '../../lib/firestoreService'
import {
  formatNumber,
  formatRupiah,
  parseNumericInput,
} from '../../lib/format'

function CurrencyInput({ id, label, value, onChange, helperText }) {
  const displayValue = value > 0 ? formatNumber(value) : ''

  return (
    <label htmlFor={id} className="flex flex-col gap-1">
      <span className="text-[12px] font-semibold text-text-muted">{label}</span>
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3.5 text-[14px] font-medium text-text-muted">
          Rp
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={displayValue}
          onChange={(e) => onChange(parseNumericInput(e.target.value))}
          placeholder="0"
          className="w-full rounded-[16px] border border-outline-variant bg-bg-app py-2.5 pr-3.5 pl-10 text-[15px] font-bold text-text-main tabular-nums placeholder:font-normal placeholder:text-text-muted/50 transition focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      {helperText && (
        <span className="text-[12px] font-medium text-primary-dark">
          {helperText}
        </span>
      )}
    </label>
  )
}

export default function StandSetupTab({
  standProfile,
  isLoading,
  submitLabel = 'Simpan Perubahan Stand',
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
        'Setup stand & modal berhasil disimpan (tersinkron otomatis).',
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
        <div className="h-5 w-40 rounded-full bg-surface-tint" />
        <div className="space-y-3">
          <div className="h-11 rounded-[16px] bg-bg-app" />
          <div className="h-11 rounded-[16px] bg-bg-app" />
          <div className="h-11 rounded-[16px] bg-bg-app" />
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Card 1: Identitas Stand */}
      <article className="rucash-card flex flex-col gap-4 p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-[16px] bg-surface-tint text-primary-dark">
            <Store className="h-5 w-5" />
          </span>
          <h2 className="text-[15px] font-bold text-text-main">
            Identitas Stand
          </h2>
        </div>

        <div className="flex flex-col gap-3">
          <label htmlFor="standName" className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-text-muted">
              Nama Stand
            </span>
            <input
              id="standName"
              type="text"
              value={form.standName || ''}
              onChange={(e) => updateField('standName', e.target.value)}
              placeholder="Contoh: Stand Kelas XI-A"
              className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3.5 py-2.5 text-[14px] font-medium text-text-main placeholder:text-text-muted/50 transition focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </label>

          <label htmlFor="className" className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-text-muted">
              Kelas
            </span>
            <input
              id="className"
              type="text"
              value={form.className || ''}
              onChange={(e) => updateField('className', e.target.value)}
              placeholder="Contoh: XI-A Banat"
              className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3.5 py-2.5 text-[14px] font-medium text-text-main placeholder:text-text-muted/50 transition focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </label>

          <label htmlFor="pjName" className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-text-muted">
              Penanggung Jawab Stand (PJ)
            </span>
            <input
              id="pjName"
              type="text"
              value={form.pjName || form.picName || ''}
              onChange={(e) => updateField('pjName', e.target.value)}
              placeholder="Nama lengkap PJ Stand"
              className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3.5 py-2.5 text-[14px] font-medium text-text-main placeholder:text-text-muted/50 transition focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </label>

          <label htmlFor="cashierName" className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-text-muted">
              Petugas Kasir
            </span>
            <input
              id="cashierName"
              type="text"
              value={form.cashierName || ''}
              onChange={(e) => updateField('cashierName', e.target.value)}
              placeholder="Nama petugas kasir"
              className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3.5 py-2.5 text-[14px] font-medium text-text-main placeholder:text-text-muted/50 transition focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </label>
        </div>
      </article>

      {/* Card 2: Modal Awal & Biaya Operasional */}
      <article className="rucash-card flex flex-col gap-4 p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-[16px] bg-surface-lavender text-text-main">
            <PiggyBank className="h-5 w-5" />
          </span>
          <h2 className="text-[15px] font-bold text-text-main">
            Modal Awal &amp; Biaya Operasional
          </h2>
        </div>

        <div className="flex flex-col gap-3">
          <CurrencyInput
            id="initialChangeFund"
            label="Modal Kembalian Awal (Uang Receh)"
            value={initialChangeFund}
            onChange={(val) => updateField('initialChangeFund', val)}
            helperText="Menambah saldo fisik laci, bukan keuntungan"
          />

          <CurrencyInput
            id="decorCost"
            label="Modal Dekorasi (Pengeluaran)"
            value={Number(form.decorCost) || 0}
            onChange={(val) => updateField('decorCost', val)}
          />

          <CurrencyInput
            id="salesCapital"
            label="Modal Jualan / Perlengkapan (Pengeluaran)"
            value={Number(form.salesCapital) || 0}
            onChange={(val) => updateField('salesCapital', val)}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-[16px] bg-bg-app p-3.5">
          <div>
            <span className="block text-[11px] font-semibold text-text-muted">
              Total Operasional
            </span>
            <span className="text-[15px] font-bold text-text-main tabular-nums">
              {formatRupiah(totalOperationalCost)}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[11px] font-semibold text-text-muted">
              Receh Laci Awal
            </span>
            <span className="text-[15px] font-bold text-primary-dark tabular-nums">
              {formatRupiah(initialChangeFund)}
            </span>
          </div>
        </div>
      </article>

      {saveMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[16px] bg-success-surface px-4 py-3 text-[13px] font-semibold text-on-success-surface"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
          <span>{saveMessage}</span>
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="rounded-[16px] bg-error-surface px-4 py-3 text-[13px] font-semibold text-on-error-surface"
        >
          {saveError}
        </div>
      )}

      <button
        type="submit"
        disabled={isSaving}
        className="shadow-soft inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[14px] font-semibold text-on-primary transition hover:bg-primary-light active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {onSaved ? (
          <>
            <span>{isSaving ? 'Menyimpan...' : submitLabel}</span>
            {!isSaving && !submitLabel.includes('→') && (
              <ArrowRight className="h-4 w-4" />
            )}
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            <span>{isSaving ? 'Menyimpan...' : submitLabel}</span>
          </>
        )}
      </button>
    </form>
  )
}
