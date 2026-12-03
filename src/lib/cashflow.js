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
