import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Handshake,
  Package,
  Pencil,
  Plus,
  Search,
  Store,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import {
  createProduct,
  deleteProduct,
  updateProduct,
} from '../../lib/firestoreService'
import {
  formatNumber,
  formatRupiah,
  parseNumericInput,
} from '../../lib/format'

function createEmptyForm(defaultStandName) {
  return {
    name: '',
    ownershipType: 'stand',
    ownerName: defaultStandName || 'Milik Stand',
    initialStock: 0,
    costPrice: 0,
    sellPrice: 0,
  }
}

export default function MasterProductsTab({
  products,
  standProfile,
  isLoading,
}) {
  const { touchAdminSession } = useAuth()
  const [filterType, setFilterType] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingProductId, setEditingProductId] = useState(null)
  const [form, setForm] = useState(() =>
    createEmptyForm(standProfile.standName),
  )
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingProduct, setDeletingProduct] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const standLabel = (standProfile.standName || '').trim() || 'Milik Stand'

  const stats = useMemo(() => {
    let standCount = 0
    let consignmentCount = 0
    let totalStock = 0

    for (const item of products) {
      if (item.ownershipType === 'consignment') {
        consignmentCount += 1
      } else {
        standCount += 1
      }
      totalStock += Number(item.initialStock) || 0
    }

    return {
      total: products.length,
      standCount,
      consignmentCount,
      totalStock,
    }
  }, [products])

  const filteredProducts = useMemo(() => {
    const queryText = searchQuery.trim().toLowerCase()
    return products.filter((item) => {
      if (filterType !== 'all' && item.ownershipType !== filterType) {
        return false
      }
      if (!queryText) return true
      const nameMatch = (item.name || '').toLowerCase().includes(queryText)
      const ownerMatch = (item.ownerName || '')
        .toLowerCase()
        .includes(queryText)
      return nameMatch || ownerMatch
    })
  }, [products, filterType, searchQuery])

  const openAddModal = () => {
    touchAdminSession(true)
    setEditingProductId(null)
    setForm(createEmptyForm(standLabel))
    setFormError('')
    setIsFormOpen(true)
  }

  const openEditModal = (product) => {
    touchAdminSession(true)
    setEditingProductId(product.id)
    setForm({
      name: product.name || '',
      ownershipType:
        product.ownershipType === 'consignment' ? 'consignment' : 'stand',
      ownerName:
        product.ownershipType === 'consignment'
          ? product.ownerName || ''
          : standLabel,
      initialStock: Number(product.initialStock) || 0,
      costPrice: Number(product.costPrice) || 0,
      sellPrice: Number(product.sellPrice) || 0,
    })
    setFormError('')
    setIsFormOpen(true)
  }

  const closeFormModal = () => {
    if (isSubmitting) return
    setIsFormOpen(false)
    setEditingProductId(null)
    setFormError('')
  }

  const handleOwnershipChange = (nextType) => {
    setForm((prev) => ({
      ...prev,
      ownershipType: nextType,
      ownerName:
        nextType === 'stand'
          ? standLabel
          : prev.ownershipType === 'stand'
            ? ''
            : prev.ownerName,
    }))
    if (formError) setFormError('')
  }

  const marginPerUnit =
    (Number(form.sellPrice) || 0) - (Number(form.costPrice) || 0)
  const marginPercent =
    form.sellPrice > 0 ? Math.round((marginPerUnit / form.sellPrice) * 100) : 0
  const estimatedTotalMargin =
    marginPerUnit * (Number(form.initialStock) || 0)

  const handleSubmitForm = async (event) => {
    event.preventDefault()
    touchAdminSession(true)

    const trimmedName = form.name.trim()
    const resolvedOwner =
      form.ownershipType === 'stand' ? standLabel : form.ownerName.trim()

    if (!trimmedName) {
      setFormError('Nama produk wajib diisi.')
      return
    }
    if (form.ownershipType === 'consignment' && !resolvedOwner) {
      setFormError('Nama penitip wajib diisi untuk Barang Titipan.')
      return
    }
    if (form.sellPrice <= 0) {
      setFormError('Harga jual harus lebih dari Rp 0.')
      return
    }

    setIsSubmitting(true)
    setFormError('')

    try {
      const payload = {
        name: trimmedName,
        ownershipType: form.ownershipType,
        ownerName: resolvedOwner,
        initialStock: form.initialStock,
        costPrice: form.costPrice,
        sellPrice: form.sellPrice,
      }

      if (editingProductId) {
        await updateProduct(editingProductId, payload)
      } else {
        await createProduct(payload)
      }

      setIsFormOpen(false)
      setEditingProductId(null)
    } catch (error) {
      setFormError(
        error?.message || 'Gagal menyimpan produk. Silakan coba lagi.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingProduct) return
    touchAdminSession(true)
    setIsDeleting(true)
    try {
      await deleteProduct(deletingProduct.id)
      setDeletingProduct(null)
    } catch (error) {
      console.error('Gagal menghapus produk:', error)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Summary Row */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rucash-card p-3.5 text-center">
          <p className="text-[11px] font-medium text-[#526077]">Total Produk</p>
          <p className="mt-1 text-[20px] font-bold text-[#0F172A] tabular-nums">
            {stats.total}
          </p>
          <p className="text-[10px] text-[#526077]">
            {stats.standCount} Stand • {stats.consignmentCount} Titipan
          </p>
        </div>

        <div className="rucash-card p-3.5 text-center">
          <p className="text-[11px] font-medium text-[#526077]">Milik Stand</p>
          <p className="mt-1 text-[20px] font-bold text-[#3B82F6] tabular-nums">
            {stats.standCount}
          </p>
          <p className="text-[10px] text-[#526077]">item aktif</p>
        </div>

        <div className="rucash-card p-3.5 text-center">
          <p className="text-[11px] font-medium text-[#526077]">Stok Awal</p>
          <p className="mt-1 text-[20px] font-bold text-[#22C55E] tabular-nums">
            {formatNumber(stats.totalStock)}
          </p>
          <p className="text-[10px] text-[#526077]">total pcs</p>
        </div>
      </div>

      {/* Toolbar: Search + Add Button */}
      <div className="rucash-card space-y-3 p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama produk atau penitip..."
              className="w-full rounded-full border border-slate-200 bg-[#F8FAFC] py-2.5 pr-4 pl-10 text-[13px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#3B82F6] px-4 py-2.5 text-[13px] font-semibold text-white shadow-[0_6px_16px_rgba(59,130,246,0.28)] transition hover:bg-[#2563EB] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Produk</span>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `Semua (${stats.total})` },
            { id: 'stand', label: `Milik Stand (${stats.standCount})` },
            {
              id: 'consignment',
              label: `Barang Titipan (${stats.consignmentCount})`,
            },
          ].map((pill) => {
            const active = filterType === pill.id
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setFilterType(pill.id)
                  touchAdminSession(true)
                }}
                className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-[#F4F7FC] text-[#526077] hover:bg-slate-200/70 hover:text-[#0F172A]'
                }`}
              >
                {pill.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Product List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rucash-card h-28 animate-pulse bg-white/80 p-4"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rucash-card flex flex-col items-center justify-center px-6 py-10 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
            <Package className="h-6 w-6" />
          </div>
          <h3 className="text-[15px] font-semibold text-[#0F172A]">
            {products.length === 0
              ? 'Belum Ada Produk Terdaftar'
              : 'Produk Tidak Ditemukan'}
          </h3>
          <p className="mt-1 max-w-xs text-[13px] text-[#526077]">
            {products.length === 0
              ? 'Tambahkan produk Milik Stand atau Barang Titipan agar siap dijual di Mesin Kasir.'
              : 'Coba ubah kata kunci pencarian atau filter kategori kepemilikan.'}
          </p>
          {products.length === 0 && (
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#3B82F6] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#2563EB]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Produk Pertama</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((product) => {
            const isConsignment = product.ownershipType === 'consignment'
            const unitMargin =
              (Number(product.sellPrice) || 0) -
              (Number(product.costPrice) || 0)

            return (
              <article
                key={product.id}
                className="rucash-card border border-white p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          isConsignment
                            ? 'bg-[#FAF5FF] text-[#A855F7]'
                            : 'bg-[#EFF6FF] text-[#3B82F6]'
                        }`}
                      >
                        {isConsignment ? (
                          <Handshake className="h-3 w-3" />
                        ) : (
                          <Store className="h-3 w-3" />
                        )}
                        <span>
                          {isConsignment ? 'Barang Titipan' : 'Milik Stand'}
                        </span>
                      </span>

                      <span className="rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D] tabular-nums">
                        Stok Awal: {formatNumber(product.initialStock)} pcs
                      </span>
                    </div>

                    <h3 className="mt-2 truncate text-[16px] font-semibold text-[#0F172A]">
                      {product.name}
                    </h3>
                    <p className="text-[12px] text-[#526077]">
                      {isConsignment ? 'Penitip: ' : 'Pemilik: '}
                      <span className="font-medium text-[#0F172A]">
                        {product.ownerName || standLabel}
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      aria-label={`Edit ${product.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F7FC] text-[#526077] transition hover:bg-[#EFF6FF] hover:text-[#3B82F6]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingProduct(product)}
                      aria-label={`Hapus ${product.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F7FC] text-[#526077] transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Pricing Breakdown */}
                <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-2xl bg-[#F4F7FC] p-3">
                  <div>
                    <p className="text-[10px] font-medium text-[#526077]">
                      {isConsignment ? 'Setor Penitip' : 'Harga Modal'}
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold text-[#0F172A] tabular-nums">
                      {formatRupiah(product.costPrice)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-medium text-[#526077]">
                      Harga Jual
                    </p>
                    <p className="mt-0.5 text-[13px] font-bold text-[#3B82F6] tabular-nums">
                      {formatRupiah(product.sellPrice)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-medium text-[#526077]">
                      Margin / pcs
                    </p>
                    <p
                      className={`mt-0.5 text-[13px] font-bold tabular-nums ${
                        unitMargin > 0
                          ? 'text-[#15803D]'
                          : unitMargin < 0
                            ? 'text-rose-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {unitMargin >= 0 ? '+' : ''}
                      {formatRupiah(unitMargin)}
                    </p>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Bottom Sheet / Modal Tambah & Edit Produk */}
      {isFormOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/45 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[32px] bg-white p-6 shadow-2xl sm:rounded-[28px]">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2
                  id="product-modal-title"
                  className="text-[18px] font-semibold text-[#0F172A]"
                >
                  {editingProductId ? 'Edit Produk' : 'Tambah Produk Baru'}
                </h2>
                <p className="text-[12px] text-[#526077]">
                  Atur kepemilikan, stok awal, dan harga jual produk.
                </p>
              </div>
              <button
                type="button"
                onClick={closeFormModal}
                aria-label="Tutup form"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-[#526077] transition hover:bg-slate-200 hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Tipe Kepemilikan */}
              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">
                  Tipe Kepemilikan
                </span>
                <div className="grid grid-cols-2 gap-2 rounded-full bg-[#F4F7FC] p-1">
                  <button
                    type="button"
                    onClick={() => handleOwnershipChange('stand')}
                    className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-semibold transition ${
                      form.ownershipType === 'stand'
                        ? 'bg-[#3B82F6] text-white shadow-sm'
                        : 'text-[#526077] hover:text-[#0F172A]'
                    }`}
                  >
                    <Store className="h-4 w-4" />
                    <span>Milik Stand</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOwnershipChange('consignment')}
                    className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-semibold transition ${
                      form.ownershipType === 'consignment'
                        ? 'bg-[#A855F7] text-white shadow-sm'
                        : 'text-[#526077] hover:text-[#0F172A]'
                    }`}
                  >
                    <Handshake className="h-4 w-4" />
                    <span>Barang Titipan</span>
                  </button>
                </div>
              </div>

              {/* Nama Produk */}
              <div>
                <label
                  htmlFor="product-name"
                  className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                >
                  Nama Produk
                </label>
                <input
                  id="product-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                    if (formError) setFormError('')
                  }}
                  placeholder="Contoh: Es Susu Kurma / Risoles Mayo"
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[14px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
                />
              </div>

              {/* Nama Pemilik / Penitip */}
              <div>
                <label
                  htmlFor="product-owner"
                  className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                >
                  {form.ownershipType === 'stand'
                    ? 'Nama Pemilik (Otomatis Nama Stand)'
                    : 'Nama Penitip'}
                </label>
                <input
                  id="product-owner"
                  type="text"
                  value={
                    form.ownershipType === 'stand' ? standLabel : form.ownerName
                  }
                  disabled={form.ownershipType === 'stand'}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, ownerName: e.target.value }))
                    if (formError) setFormError('')
                  }}
                  placeholder="Contoh: Ustadzah Aisyah / Kelas X"
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[14px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-[#526077]"
                />
              </div>

              {/* Stok Awal */}
              <div>
                <label
                  htmlFor="product-stock"
                  className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                >
                  Stok Awal (pcs)
                </label>
                <input
                  id="product-stock"
                  type="text"
                  inputMode="numeric"
                  value={
                    form.initialStock > 0 ? formatNumber(form.initialStock) : ''
                  }
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      initialStock: parseNumericInput(e.target.value),
                    }))
                  }
                  placeholder="0"
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[14px] font-semibold text-[#0F172A] tabular-nums placeholder:font-normal placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
                />
              </div>

              {/* Harga Modal/Setor & Harga Jual */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="product-cost"
                    className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                  >
                    {form.ownershipType === 'consignment'
                      ? 'Harga Setor Penitip / pcs'
                      : 'Harga Modal / pcs'}
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[13px] font-semibold text-[#526077]">
                      Rp
                    </span>
                    <input
                      id="product-cost"
                      type="text"
                      inputMode="numeric"
                      value={
                        form.costPrice > 0 ? formatNumber(form.costPrice) : ''
                      }
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          costPrice: parseNumericInput(e.target.value),
                        }))
                      }
                      placeholder="0"
                      className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] py-3 pr-4 pl-11 text-[14px] font-semibold text-[#0F172A] tabular-nums placeholder:font-normal placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="product-sell"
                    className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                  >
                    Harga Jual / pcs
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[13px] font-semibold text-[#526077]">
                      Rp
                    </span>
                    <input
                      id="product-sell"
                      type="text"
                      inputMode="numeric"
                      value={
                        form.sellPrice > 0 ? formatNumber(form.sellPrice) : ''
                      }
                      onChange={(e) => {
                        setForm((prev) => ({
                          ...prev,
                          sellPrice: parseNumericInput(e.target.value),
                        }))
                        if (formError) setFormError('')
                      }}
                      placeholder="0"
                      className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] py-3 pr-4 pl-11 text-[14px] font-semibold text-[#0F172A] tabular-nums placeholder:font-normal placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Live Preview Margin / Laba per pcs */}
              <div
                className={`rounded-2xl border p-4 ${
                  marginPerUnit < 0
                    ? 'border-rose-200 bg-rose-50'
                    : marginPerUnit === 0
                      ? 'border-amber-200 bg-amber-50'
                      : 'border-[#22C55E]/25 bg-[#F0FDF4]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[12px] font-medium text-[#0F172A]">
                    <TrendingUp
                      className={`h-4 w-4 ${
                        marginPerUnit < 0
                          ? 'text-rose-600'
                          : marginPerUnit === 0
                            ? 'text-amber-600'
                            : 'text-[#22C55E]'
                      }`}
                    />
                    <span>Preview Margin / Laba per pcs</span>
                  </span>
                  {form.sellPrice > 0 && (
                    <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F172A] tabular-nums">
                      {marginPercent}%
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <p
                    className={`text-[22px] font-bold tabular-nums ${
                      marginPerUnit < 0
                        ? 'text-rose-600'
                        : marginPerUnit === 0
                          ? 'text-amber-700'
                          : 'text-[#15803D]'
                    }`}
                  >
                    {marginPerUnit >= 0 ? '+' : ''}
                    {formatRupiah(marginPerUnit)}
                  </p>
                  <p className="text-[11px] text-[#526077] tabular-nums">
                    Potensi habis:{' '}
                    <strong className="text-[#0F172A]">
                      {formatRupiah(estimatedTotalMargin)}
                    </strong>
                  </p>
                </div>

                {marginPerUnit < 0 && (
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Harga jual lebih rendah dari harga modal/setor!
                    </span>
                  </p>
                )}
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-[12px] font-medium text-rose-600"
                >
                  {formError}
                </p>
              )}

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeFormModal}
                  className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-3 text-[13px] font-semibold text-[#526077] transition hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 rounded-full bg-[#3B82F6] px-4 py-3 text-[13px] font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.28)] transition hover:bg-[#2563EB] disabled:opacity-60"
                >
                  {isSubmitting
                    ? 'Menyimpan...'
                    : editingProductId
                      ? 'Simpan Perubahan'
                      : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Produk */}
      {deletingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-5 backdrop-blur-xs"
        >
          <div className="rucash-card w-full max-w-sm p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <h3 className="text-[17px] font-semibold text-[#0F172A]">
              Hapus Produk?
            </h3>
            <p className="mt-1.5 text-[13px] text-[#526077]">
              Produk{' '}
              <strong className="text-[#0F172A]">
                {deletingProduct.name}
              </strong>{' '}
              akan dihapus dari Master Produk.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingProduct(null)}
                className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#526077] hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 rounded-full bg-rose-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
