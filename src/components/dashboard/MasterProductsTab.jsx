import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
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
  soldQtyByProduct = {},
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
    <div className="flex flex-col gap-4">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex flex-col">
          <h1 className="text-[28px] leading-[34px] font-extrabold tracking-tight text-text-main">
            Master Produk
          </h1>
          <span className="text-[12px] font-medium text-text-muted tabular-nums">
            {stats.total} Jenis Produk • Total Stok Awal:{' '}
            {formatNumber(stats.totalStock)} pcs
          </span>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="shadow-soft inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-3.5 py-2 text-[12px] font-semibold text-on-primary transition hover:bg-primary-light active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="rucash-card flex flex-col gap-2.5 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari produk atau nama penitip..."
            className="w-full rounded-full border border-outline-variant bg-bg-app py-2 pr-4 pl-10 text-[14px] font-medium text-text-main placeholder:text-text-muted/60 transition focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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
                className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                  active
                    ? 'bg-dark-surface text-on-dark-surface'
                    : 'bg-bg-app text-text-muted hover:text-text-main'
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
        <div className="space-y-2.5">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rucash-card h-28 animate-pulse bg-surface/80 p-4"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rucash-card flex flex-col items-center justify-center px-6 py-10 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-tint text-primary-dark">
            <Package className="h-6 w-6" />
          </div>
          <h3 className="text-[15px] font-bold text-text-main">
            {products.length === 0
              ? 'Belum Ada Produk Terdaftar'
              : 'Produk Tidak Ditemukan'}
          </h3>
          <p className="mt-1 max-w-xs text-[13px] font-medium text-text-muted">
            {products.length === 0
              ? 'Tambahkan produk Milik Stand atau Barang Titipan agar siap dijual di Mesin Kasir.'
              : 'Coba ubah kata kunci pencarian atau filter kategori kepemilikan.'}
          </p>
          {products.length === 0 && (
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-[13px] font-semibold text-on-primary shadow-soft transition hover:bg-primary-light"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Produk Pertama</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filteredProducts.map((product) => {
            const isConsignment = product.ownershipType === 'consignment'
            const initialStock = Math.max(0, Number(product.initialStock) || 0)
            const soldQty = soldQtyByProduct[product.id] || 0
            const remainingStock = Math.max(0, initialStock - soldQty)

            return (
              <article
                key={product.id}
                className="rucash-card flex flex-col gap-3 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h2 className="truncate text-[15px] font-bold text-text-main">
                      {product.name}
                    </h2>
                    <span
                      className={`inline-flex self-start rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                        isConsignment
                          ? 'bg-surface-lavender text-text-main'
                          : 'bg-surface-tint text-primary-dark'
                      }`}
                    >
                      {isConsignment
                        ? `Titipan: ${product.ownerName || 'Penitip'}`
                        : 'Milik Stand'}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      aria-label={`Edit ${product.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-app text-text-main transition hover:bg-surface-tint"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingProduct(product)}
                      aria-label={`Hapus ${product.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-error-surface text-on-error-surface transition hover:opacity-85"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-outline-variant pt-2.5">
                  <div>
                    <span className="block text-[11px] font-semibold text-text-muted">
                      Stok (Sisa/Awal)
                    </span>
                    <span className="text-[14px] font-bold text-text-main tabular-nums">
                      {formatNumber(remainingStock)} /{' '}
                      {formatNumber(initialStock)}
                    </span>
                  </div>

                  <div>
                    <span className="block text-[11px] font-semibold text-text-muted">
                      {isConsignment ? 'Setor Penitip' : 'Modal/pcs'}
                    </span>
                    <span className="text-[14px] font-bold text-text-main tabular-nums">
                      {formatRupiah(product.costPrice)}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="block text-[11px] font-semibold text-text-muted">
                      Harga Jual
                    </span>
                    <span className="text-[14px] font-bold text-primary-dark tabular-nums">
                      {formatRupiah(product.sellPrice)}
                    </span>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Bottom Sheet Tambah & Edit Produk */}
      {isFormOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-text-main/40 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="shadow-float max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-surface p-6 sm:rounded-[28px]">
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="product-modal-title"
                className="text-[18px] font-bold text-text-main"
              >
                {editingProductId ? 'Edit Produk' : 'Tambah Produk'}
              </h2>
              <button
                type="button"
                onClick={closeFormModal}
                aria-label="Tutup form"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-app text-text-muted hover:text-text-main"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="flex flex-col gap-3.5">
              {/* Tipe Kepemilikan */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleOwnershipChange('stand')}
                  className={`rounded-full py-2 text-[12px] font-semibold transition ${
                    form.ownershipType === 'stand'
                      ? 'bg-dark-surface text-on-dark-surface'
                      : 'bg-bg-app text-text-muted'
                  }`}
                >
                  Milik Stand
                </button>
                <button
                  type="button"
                  onClick={() => handleOwnershipChange('consignment')}
                  className={`rounded-full py-2 text-[12px] font-semibold transition ${
                    form.ownershipType === 'consignment'
                      ? 'bg-dark-surface text-on-dark-surface'
                      : 'bg-bg-app text-text-muted'
                  }`}
                >
                  Barang Titipan
                </button>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-text-muted">
                  Nama Produk
                </span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                    if (formError) setFormError('')
                  }}
                  placeholder="Contoh: Risoles Mayo Smoked Beef"
                  className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3.5 py-2.5 text-[14px] font-medium text-text-main focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-text-muted">
                  {form.ownershipType === 'stand'
                    ? 'Nama Pemilik (Otomatis Nama Stand)'
                    : 'Nama Penitip (wajib jika Barang Titipan)'}
                </span>
                <input
                  type="text"
                  value={
                    form.ownershipType === 'stand' ? standLabel : form.ownerName
                  }
                  disabled={form.ownershipType === 'stand'}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, ownerName: e.target.value }))
                    if (formError) setFormError('')
                  }}
                  placeholder="Contoh: Nafisah (XI-B)"
                  className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3.5 py-2.5 text-[14px] font-medium text-text-main focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none disabled:opacity-65"
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-text-muted">
                    Stok Awal
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={
                      form.initialStock > 0
                        ? formatNumber(form.initialStock)
                        : ''
                    }
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        initialStock: parseNumericInput(e.target.value),
                      }))
                    }
                    placeholder="0"
                    className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3 py-2 text-[13px] font-bold text-text-main tabular-nums focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-text-muted">
                    {form.ownershipType === 'consignment'
                      ? 'Setor/pcs'
                      : 'Modal/pcs'}
                  </span>
                  <input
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
                    className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3 py-2 text-[13px] font-bold text-text-main tabular-nums focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-text-muted">
                    Jual/pcs
                  </span>
                  <input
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
                    className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-3 py-2 text-[13px] font-bold text-text-main tabular-nums focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                </label>
              </div>

              {/* Estimasi Margin */}
              <div
                className={`flex items-center justify-between rounded-[16px] p-3 ${
                  marginPerUnit < 0
                    ? 'bg-error-surface text-on-error-surface'
                    : 'bg-success-surface text-on-success-surface'
                }`}
              >
                <span className="text-[12px] font-semibold">
                  {marginPerUnit < 0
                    ? 'Harga jual di bawah modal!'
                    : 'Estimasi Margin / Untung per pcs'}
                </span>
                <span className="text-[15px] font-bold tabular-nums">
                  {marginPerUnit >= 0 ? '+' : ''}
                  {formatRupiah(marginPerUnit)}
                </span>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="flex items-center gap-1.5 rounded-[16px] bg-error-surface px-3 py-2 text-[12px] font-semibold text-on-error-surface"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-full bg-primary py-3 text-[14px] font-semibold text-on-primary transition hover:bg-primary-light disabled:opacity-60"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Produk'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Konfirmasi Hapus Produk */}
      {deletingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-text-main/40 p-5 backdrop-blur-[2px]"
        >
          <div className="rucash-card w-full max-w-sm p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-error-surface text-on-error-surface">
              <Trash2 className="h-6 w-6" />
            </div>
            <h3 className="text-[18px] font-bold text-text-main">
              Hapus Produk?
            </h3>
            <p className="mt-1 text-[13px] font-medium text-text-muted">
              Produk{' '}
              <strong className="text-text-main">{deletingProduct.name}</strong>{' '}
              akan dihapus dari Master Produk.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingProduct(null)}
                className="flex-1 rounded-full bg-bg-app py-2.5 text-[13px] font-semibold text-text-main"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 rounded-full bg-error py-2.5 text-[13px] font-semibold text-on-error disabled:opacity-60"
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
