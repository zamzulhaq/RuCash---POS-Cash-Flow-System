export function formatRupiah(value) {
  const num = Number(value) || 0
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatNumber(value) {
  const num = Number(value) || 0
  return new Intl.NumberFormat('id-ID').format(num)
}

export function parseNumericInput(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? Math.max(0, raw) : 0
  const cleaned = String(raw || '').replace(/[^\d]/g, '')
  if (!cleaned) return 0
  return Number.parseInt(cleaned, 10) || 0
}
