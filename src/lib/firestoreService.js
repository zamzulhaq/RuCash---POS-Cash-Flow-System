import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'

export const DEFAULT_STAND_PROFILE = {
  standName: '',
  className: '',
  pjName: '',
  cashierName: '',
  initialChangeFund: 0,
  decorCost: 0,
  salesCapital: 0,
  profitDistributionAmount: 0,
  profitDistributionNote: '',
  issuesNote: '',
  otherNotes: '',
}

const STAND_PROFILE_DOC_PATH = ['stand_profile', 'main']
const PRODUCTS_COLLECTION = 'products'
const TRANSACTIONS_COLLECTION = 'transactions'

function ensureDb() {
  if (!db) {
    throw new Error(
      'Firestore belum terinisialisasi. Periksa konfigurasi Firebase di .env.local.',
    )
  }
  return db
}

/**
 * Saat offline atau jaringan venue lambat, Firestore persistentLocalCache sudah
 * menyimpan mutasi ke IndexedDB secara lokal sebelum Promise server ACK selesai.
 * Helper ini mencegah UI kasir menggantung menunggu ACK jaringan.
 */
async function awaitWithOfflineGrace(writePromise, timeoutMs = 2000) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    writePromise.catch((err) =>
      console.warn('[Firestore Offline Queue] Gagal sinkronisasi:', err),
    )
    return { queuedOffline: true }
  }

  let timerId
  try {
    const result = await Promise.race([
      writePromise.then(() => ({ queuedOffline: false })),
      new Promise((resolve) => {
        timerId = window.setTimeout(
          () => resolve({ queuedOffline: true }),
          timeoutMs,
        )
      }),
    ])
    return result
  } finally {
    if (timerId) window.clearTimeout(timerId)
  }
}

export function isStandProfileComplete(profile) {
  if (!profile) return false
  const hasStandName = Boolean((profile.standName || '').trim())
  const hasPicName = Boolean((profile.pjName || profile.picName || '').trim())
  return hasStandName && hasPicName
}

export async function getStandProfileOnce() {
  if (!db) {
    return { ...DEFAULT_STAND_PROFILE }
  }

  try {
    const ref = doc(db, ...STAND_PROFILE_DOC_PATH)
    const snapshot = await getDoc(ref)
    if (snapshot.exists()) {
      return {
        ...DEFAULT_STAND_PROFILE,
        ...snapshot.data(),
      }
    }
    return { ...DEFAULT_STAND_PROFILE }
  } catch (error) {
    console.warn('[Firestore] Gagal membaca stand_profile/main:', error)
    return { ...DEFAULT_STAND_PROFILE }
  }
}

export function subscribeStandProfile(onData, onError) {
  if (!db) {
    onData({ ...DEFAULT_STAND_PROFILE })
    return () => {}
  }

  const ref = doc(db, ...STAND_PROFILE_DOC_PATH)
  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        onData({
          ...DEFAULT_STAND_PROFILE,
          ...snapshot.data(),
        })
      } else {
        onData({ ...DEFAULT_STAND_PROFILE })
      }
    },
    (error) => {
      console.error('[Firestore] Gagal memuat stand_profile/main:', error)
      if (onError) onError(error)
    },
  )
}

export async function saveStandProfile(profile) {
  const firestore = ensureDb()
  const ref = doc(firestore, ...STAND_PROFILE_DOC_PATH)

  const trimmedPj = (profile.pjName || profile.picName || '').trim()
  const payload = {
    standName: (profile.standName || '').trim(),
    className: (profile.className || '').trim(),
    pjName: trimmedPj,
    picName: trimmedPj,
    cashierName: (profile.cashierName || '').trim(),
    initialChangeFund: Math.max(0, Number(profile.initialChangeFund) || 0),
    decorCost: Math.max(0, Number(profile.decorCost) || 0),
    salesCapital: Math.max(0, Number(profile.salesCapital) || 0),
    updatedAt: Date.now(),
  }

  await awaitWithOfflineGrace(setDoc(ref, payload, { merge: true }))
  return payload
}

export function subscribeProducts(onData, onError) {
  if (!db) {
    onData([])
    return () => {}
  }

  const q = query(
    collection(db, PRODUCTS_COLLECTION),
    orderBy('createdAt', 'desc'),
  )

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }))
      onData(items)
    },
    (error) => {
      console.error('[Firestore] Gagal memuat products:', error)
      if (onError) onError(error)
    },
  )
}

export async function createProduct(product) {
  const firestore = ensureDb()
  const now = Date.now()

  const payload = {
    name: (product.name || '').trim(),
    ownershipType:
      product.ownershipType === 'consignment' ? 'consignment' : 'stand',
    ownerName: (product.ownerName || '').trim(),
    initialStock: Math.max(0, Number(product.initialStock) || 0),
    costPrice: Math.max(0, Number(product.costPrice) || 0),
    sellPrice: Math.max(0, Number(product.sellPrice) || 0),
    createdAt: now,
    updatedAt: now,
  }

  const ref = doc(collection(firestore, PRODUCTS_COLLECTION))
  await awaitWithOfflineGrace(setDoc(ref, payload))
  return { id: ref.id, ...payload }
}

export async function updateProduct(productId, product) {
  const firestore = ensureDb()
  const ref = doc(firestore, PRODUCTS_COLLECTION, productId)

  const payload = {
    name: (product.name || '').trim(),
    ownershipType:
      product.ownershipType === 'consignment' ? 'consignment' : 'stand',
    ownerName: (product.ownerName || '').trim(),
    initialStock: Math.max(0, Number(product.initialStock) || 0),
    costPrice: Math.max(0, Number(product.costPrice) || 0),
    sellPrice: Math.max(0, Number(product.sellPrice) || 0),
    updatedAt: Date.now(),
  }

  await awaitWithOfflineGrace(updateDoc(ref, payload))
  return { id: productId, ...payload }
}

export async function deleteProduct(productId) {
  const firestore = ensureDb()
  const ref = doc(firestore, PRODUCTS_COLLECTION, productId)
  await awaitWithOfflineGrace(deleteDoc(ref))
}

export function subscribeTransactions(onData, onError) {
  if (!db) {
    onData([])
    return () => {}
  }

  const q = query(
    collection(db, TRANSACTIONS_COLLECTION),
    orderBy('createdAt', 'desc'),
  )

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }))
      onData(items)
    },
    (error) => {
      console.error('[Firestore] Gagal memuat transactions:', error)
      if (onError) onError(error)
    },
  )
}

export async function createTransaction({
  items,
  totalAmount,
  cashReceived,
  changeAmount,
}) {
  const firestore = ensureDb()
  const normalizedItems = (items || []).map((item) => {
    const qty = Math.max(1, Number(item.qty) || 1)
    const sellPrice = Math.max(0, Number(item.sellPrice) || 0)
    const costPrice = Math.max(0, Number(item.costPrice) || 0)
    return {
      productId: item.productId,
      productName: (item.productName || '').trim(),
      ownershipType:
        item.ownershipType === 'consignment' ? 'consignment' : 'stand',
      ownerName: (item.ownerName || '').trim(),
      costPrice,
      sellPrice,
      qty,
      subtotal: qty * sellPrice,
    }
  })

  const computedTotal =
    typeof totalAmount === 'number'
      ? Math.max(0, totalAmount)
      : normalizedItems.reduce((sum, item) => sum + item.subtotal, 0)
  const received = Math.max(0, Number(cashReceived) || 0)
  const computedChange =
    typeof changeAmount === 'number'
      ? Math.max(0, changeAmount)
      : Math.max(0, received - computedTotal)

  const payload = {
    items: normalizedItems,
    totalAmount: computedTotal,
    cashReceived: received,
    changeAmount: computedChange,
    status: 'completed',
    createdAt: Date.now(),
  }

  const ref = doc(collection(firestore, TRANSACTIONS_COLLECTION))
  const { queuedOffline } = await awaitWithOfflineGrace(setDoc(ref, payload))
  return { id: ref.id, ...payload, queuedOffline }
}

export async function voidTransaction(txId) {
  const firestore = ensureDb()
  const ref = doc(firestore, TRANSACTIONS_COLLECTION, txId)
  await awaitWithOfflineGrace(
    updateDoc(ref, {
      status: 'voided',
      voidedAt: Date.now(),
      updatedAt: Date.now(),
    }),
  )
}

export async function updateTransaction(txId, updatedPayload) {
  const firestore = ensureDb()
  const ref = doc(firestore, TRANSACTIONS_COLLECTION, txId)

  const normalizedItems = (updatedPayload.items || [])
    .filter((item) => Math.max(0, Number(item.qty) || 0) > 0)
    .map((item) => {
      const qty = Math.max(1, Number(item.qty) || 1)
      const sellPrice = Math.max(0, Number(item.sellPrice) || 0)
      const costPrice = Math.max(0, Number(item.costPrice) || 0)
      return {
        productId: item.productId,
        productName: (item.productName || '').trim(),
        ownershipType:
          item.ownershipType === 'consignment' ? 'consignment' : 'stand',
        ownerName: (item.ownerName || '').trim(),
        costPrice,
        sellPrice,
        qty,
        subtotal: qty * sellPrice,
      }
    })

  const totalAmount = normalizedItems.reduce(
    (sum, item) => sum + item.subtotal,
    0,
  )
  const cashReceived = Math.max(0, Number(updatedPayload.cashReceived) || 0)
  const changeAmount = Math.max(0, cashReceived - totalAmount)
  const status = updatedPayload.status === 'voided' ? 'voided' : 'completed'

  const payload = {
    items: normalizedItems,
    totalAmount,
    cashReceived,
    changeAmount,
    status,
    updatedAt: Date.now(),
  }

  await awaitWithOfflineGrace(updateDoc(ref, payload))
  return { id: txId, ...payload }
}

export async function deleteTransaction(txId) {
  const firestore = ensureDb()
  const ref = doc(firestore, TRANSACTIONS_COLLECTION, txId)
  await awaitWithOfflineGrace(deleteDoc(ref))
}

export async function saveStandEvaluation({
  profitDistributionAmount,
  issuesNote,
  otherNotes,
}) {
  const firestore = ensureDb()
  const ref = doc(firestore, ...STAND_PROFILE_DOC_PATH)
  const payload = {
    profitDistributionAmount: Math.max(0, Number(profitDistributionAmount) || 0),
    issuesNote: (issuesNote || '').trim(),
    otherNotes: (otherNotes || '').trim(),
    updatedAt: Date.now(),
  }

  await awaitWithOfflineGrace(setDoc(ref, payload, { merge: true }))
  return payload
}

async function deleteCollectionDocs(firestore, collectionName) {
  const snapshot = await getDocs(collection(firestore, collectionName))
  if (snapshot.empty) return

  const docs = snapshot.docs
  const chunkSize = 400
  for (let i = 0; i < docs.length; i += chunkSize) {
    const batch = writeBatch(firestore)
    for (const item of docs.slice(i, i + chunkSize)) {
      batch.delete(item.ref)
    }
    await awaitWithOfflineGrace(batch.commit())
  }
}

export async function resetEventData() {
  const firestore = ensureDb()

  await deleteCollectionDocs(firestore, TRANSACTIONS_COLLECTION)
  await deleteCollectionDocs(firestore, PRODUCTS_COLLECTION)

  const profileRef = doc(firestore, ...STAND_PROFILE_DOC_PATH)
  await awaitWithOfflineGrace(
    setDoc(profileRef, {
      ...DEFAULT_STAND_PROFILE,
      standName: '',
      className: '',
      pjName: '',
      picName: '',
      cashierName: '',
      initialChangeFund: 0,
      decorCost: 0,
      salesCapital: 0,
      profitDistributionAmount: 0,
      profitDistributionNote: '',
      issuesNote: '',
      otherNotes: '',
      updatedAt: Date.now(),
    }),
  )
}

// Re-export addDoc reference if needed later
export { addDoc }
