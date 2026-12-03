export function computeSoldQtyByProduct(transactions = []) {
  const soldMap = {}

  for (const tx of transactions) {
    if (tx.status !== 'completed') continue
    const items = Array.isArray(tx.items) ? tx.items : []
    for (const item of items) {
      if (!item.productId) continue
      const qty = Math.max(0, Number(item.qty) || 0)
      soldMap[item.productId] = (soldMap[item.productId] || 0) + qty
    }
  }

  return soldMap
}

export function computeFinancialSummary(standProfile = {}, transactions = []) {
  const initialChangeFund = Math.max(
    0,
    Number(standProfile.initialChangeFund) || 0,
  )
  const decorCost = Math.max(0, Number(standProfile.decorCost) || 0)
  const salesCapital = Math.max(0, Number(standProfile.salesCapital) || 0)

  let totalRevenue = 0
  let totalConsignmentPayout = 0
  let completedCount = 0

  for (const tx of transactions) {
    if (tx.status !== 'completed') continue
    completedCount += 1
    totalRevenue += Math.max(0, Number(tx.totalAmount) || 0)

    const items = Array.isArray(tx.items) ? tx.items : []
    for (const item of items) {
      if (item.ownershipType === 'consignment') {
        const qty = Math.max(0, Number(item.qty) || 0)
        const costPrice = Math.max(0, Number(item.costPrice) || 0)
        totalConsignmentPayout += qty * costPrice
      }
    }
  }

  const totalExpenses = decorCost + salesCapital + totalConsignmentPayout
  const netProfit = totalRevenue - totalExpenses
  const cashDrawerBalance = initialChangeFund + totalRevenue - totalExpenses

  return {
    completedCount,
    totalRevenue,
    totalConsignmentPayout,
    totalExpenses,
    netProfit,
    cashDrawerBalance,
    initialChangeFund,
  }
}

export function buildCashFlowReport(
  standProfile = {},
  products = [],
  transactions = [],
) {
  const standLabel = (standProfile.standName || '').trim() || 'Milik Stand'
  const modalKembalianAwal = Math.max(
    0,
    Number(standProfile.initialChangeFund) || 0,
  )
  const modalDekorasi = Math.max(0, Number(standProfile.decorCost) || 0)
  const modalJualan = Math.max(0, Number(standProfile.salesCapital) || 0)
  const pembagianKeuntungan = Math.max(
    0,
    Number(standProfile.profitDistributionAmount) || 0,
  )

  const soldByProduct = {}
  let completedTransactionCount = 0

  for (const tx of transactions) {
    if (tx.status !== 'completed') continue
    completedTransactionCount += 1
    const items = Array.isArray(tx.items) ? tx.items : []
    for (const item of items) {
      if (!item.productId) continue
      const qty = Math.max(0, Number(item.qty) || 0)
      const sellPrice = Math.max(0, Number(item.sellPrice) || 0)
      const costPrice = Math.max(0, Number(item.costPrice) || 0)
      const subtotal = Math.max(0, Number(item.subtotal) || qty * sellPrice)

      if (!soldByProduct[item.productId]) {
        soldByProduct[item.productId] = {
          qty: 0,
          revenue: 0,
          consignmentCost: 0,
          fallbackItem: item,
        }
      }

      soldByProduct[item.productId].qty += qty
      soldByProduct[item.productId].revenue += subtotal
      if (item.ownershipType === 'consignment') {
        soldByProduct[item.productId].consignmentCost += qty * costPrice
      }
    }
  }

  const seenProductIds = new Set()
  const rawRows = []

  // Susun baris dari Master Produk
  for (const product of products) {
    seenProductIds.add(product.id)
    const agg = soldByProduct[product.id]
    const initialStock = Math.max(0, Number(product.initialStock) || 0)
    const soldQty = agg ? agg.qty : 0
    const remainingStock = Math.max(0, initialStock - soldQty)
    const sellPrice = Math.max(0, Number(product.sellPrice) || 0)
    const costPrice = Math.max(0, Number(product.costPrice) || 0)
    const ownershipType =
      product.ownershipType === 'consignment' ? 'consignment' : 'stand'
    const ownerName =
      ownershipType === 'consignment'
        ? (product.ownerName || '').trim() || 'Penitip'
        : (product.ownerName || '').trim() || standLabel

    const totalSales = agg ? agg.revenue : soldQty * sellPrice
    const consignmentPayout =
      ownershipType === 'consignment'
        ? agg
          ? agg.consignmentCost
          : soldQty * costPrice
        : 0

    rawRows.push({
      id: product.id,
      name: product.name || 'Tanpa Nama',
      ownershipType,
      ownerName,
      initialStock,
      soldQty,
      remainingStock,
      costPrice,
      sellPrice,
      totalSales,
      consignmentPayout,
    })
  }

  // Sertakan produk dari transaksi completed yang mungkin sudah dihapus dari Master Produk
  for (const [productId, agg] of Object.entries(soldByProduct)) {
    if (seenProductIds.has(productId)) continue
    const fallback = agg.fallbackItem || {}
    const ownershipType =
      fallback.ownershipType === 'consignment' ? 'consignment' : 'stand'
    const ownerName =
      ownershipType === 'consignment'
        ? (fallback.ownerName || '').trim() || 'Penitip'
        : (fallback.ownerName || '').trim() || standLabel
    const sellPrice = Math.max(0, Number(fallback.sellPrice) || 0)
    const costPrice = Math.max(0, Number(fallback.costPrice) || 0)

    rawRows.push({
      id: productId,
      name: `${fallback.productName || 'Produk Terhapus'} (Arsip)`,
      ownershipType,
      ownerName,
      initialStock: agg.qty,
      soldQty: agg.qty,
      remainingStock: 0,
      costPrice,
      sellPrice,
      totalSales: agg.revenue,
      consignmentPayout:
        ownershipType === 'consignment' ? agg.consignmentCost : 0,
    })
  }

  // Urutkan Milik Stand dulu, lalu Barang Titipan (alfabetis)
  rawRows.sort((a, b) => {
    if (a.ownershipType !== b.ownershipType) {
      return a.ownershipType === 'stand' ? -1 : 1
    }
    return a.name.localeCompare(b.name, 'id-ID')
  })

  const salesRows = rawRows.map((row, idx) => ({
    no: idx + 1,
    ...row,
  }))

  const totals = salesRows.reduce(
    (acc, row) => {
      acc.initialStock += row.initialStock
      acc.soldQty += row.soldQty
      acc.remainingStock += row.remainingStock
      acc.totalSales += row.totalSales
      acc.consignmentPayout += row.consignmentPayout
      return acc
    },
    {
      initialStock: 0,
      soldQty: 0,
      remainingStock: 0,
      totalSales: 0,
      consignmentPayout: 0,
    },
  )

  const pendapatanKeseluruhan = totals.totalSales
  const pembayaranBarangTitipan = totals.consignmentPayout
  const totalPemasukan = pendapatanKeseluruhan
  const totalPengeluaran = modalDekorasi + modalJualan + pembayaranBarangTitipan
  const keuntunganBersih = totalPemasukan - totalPengeluaran
  const saldoAkhirKas = modalKembalianAwal + totalPemasukan - totalPengeluaran

  // Kelompokkan barang tidak terjual (sisa > 0) berdasarkan Nama Pemilik/Penitip
  const unsoldMap = new Map()
  for (const row of salesRows) {
    if (row.remainingStock <= 0) continue
    const key = `${row.ownershipType}::${row.ownerName}`
    if (!unsoldMap.has(key)) {
      unsoldMap.set(key, {
        ownerName: row.ownerName,
        ownershipType: row.ownershipType,
        items: [],
        totalRemainingPcs: 0,
      })
    }
    const group = unsoldMap.get(key)
    group.items.push({
      id: row.id,
      name: row.name,
      initialStock: row.initialStock,
      soldQty: row.soldQty,
      remainingStock: row.remainingStock,
    })
    group.totalRemainingPcs += row.remainingStock
  }

  const unsoldByOwner = Array.from(unsoldMap.values()).sort((a, b) => {
    if (a.ownershipType !== b.ownershipType) {
      return a.ownershipType === 'consignment' ? -1 : 1
    }
    return a.ownerName.localeCompare(b.ownerName, 'id-ID')
  })

  return {
    completedTransactionCount,
    salesRows,
    salesTotals: totals,
    cashFlow: {
      pendapatanKeseluruhan,
      modalDekorasi,
      modalJualan,
      pembayaranBarangTitipan,
      modalKembalianAwal,
      pembagianKeuntungan,
    },
    summary: {
      totalPemasukan,
      totalPengeluaran,
      keuntunganBersih,
      saldoAkhirKas,
    },
    unsoldByOwner,
  }
}

export function downloadBackupJson({ standProfile, products, transactions }) {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`

  const payload = {
    app: 'RuCash POS & Cash Flow System',
    event: 'Muslimahpreneur Day - SMP & SMA Banat Takwin Huffazh (Tema: BERKAH)',
    exportedAt: now.toISOString(),
    stand_profile: standProfile,
    products,
    transactions,
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `rucash-backup-${stamp}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function isTodayTimestamp(timestamp) {
  if (!timestamp) return false
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return false
  const now = new Date()
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  )
}

export function formatTimeWIB(timestamp) {
  if (!timestamp) return '--:--'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '--:--'
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
