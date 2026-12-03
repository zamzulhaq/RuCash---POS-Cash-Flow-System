import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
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
  profitDistributionNote: '',
  issuesNote: '',
  otherNotes: '',
}

const STAND_PROFILE_DOC_PATH = ['stand_profile', 'main']
const PRODUCTS_COLLECTION = 'products'

function ensureDb() {
  if (!db) {
    throw new Error(
      'Firestore belum terinisialisasi. Periksa konfigurasi Firebase di .env.local.',
    )
  }
  return db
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

  const payload = {
    standName: (profile.standName || '').trim(),
    className: (profile.className || '').trim(),
    pjName: (profile.pjName || '').trim(),
    cashierName: (profile.cashierName || '').trim(),
    initialChangeFund: Math.max(0, Number(profile.initialChangeFund) || 0),
    decorCost: Math.max(0, Number(profile.decorCost) || 0),
    salesCapital: Math.max(0, Number(profile.salesCapital) || 0),
    updatedAt: Date.now(),
  }

  await setDoc(ref, payload, { merge: true })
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

  const docRef = await addDoc(collection(firestore, PRODUCTS_COLLECTION), payload)
  return { id: docRef.id, ...payload }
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

  await updateDoc(ref, payload)
  return { id: productId, ...payload }
}

export async function deleteProduct(productId) {
  const firestore = ensureDb()
  const ref = doc(firestore, PRODUCTS_COLLECTION, productId)
  await deleteDoc(ref)
}
