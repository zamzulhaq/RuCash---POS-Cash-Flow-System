import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Clock,
  Coins,
  Database,
  FileBarChart2,
  Lock,
  LogOut,
  Package,
  Store,
  Wallet,
} from 'lucide-react'
import ConnectionStatusBadge from '../components/ConnectionStatusBadge'
import MasterProductsTab from '../components/dashboard/MasterProductsTab'
import StandSetupTab from '../components/dashboard/StandSetupTab'
import { ADMIN_GRACE_PERIOD_MS, useAuth } from '../context/useAuth'
import { computeFinancialSummary } from '../lib/cashflow'
import { isFirebaseConfigured } from '../lib/firebase'
import {
  DEFAULT_STAND_PROFILE,
  subscribeProducts,
  subscribeStandProfile,
  subscribeTransactions,
} from '../lib/firestoreService'
import { formatRupiah } from '../lib/format'

const TABS = [
  { id: 'setup', label: 'Setup Stand', icon: Store },
  { id: 'products', label: 'Master Produk', icon: Package },
  { id: 'report', label: 'Cash Flow', icon: FileBarChart2 },
]

function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const {
    lastAdminAuthAt,
    touchAdminSession,
    lockDashboardNow,
    resetFullSession,
  } = useAuth()

  const [activeTab, setActiveTab] = useState('setup')
  const [now, setNow] = useState(() => Date.now())
  const [standProfile, setStandProfile] = useState(DEFAULT_STAND_PROFILE)
  const [isStandLoading, setIsStandLoading] = useState(true)
  const [products, setProducts] = useState([])
  const [isProductsLoading, setIsProductsLoading] = useState(true)
  const [transactions, setTransactions] = useState([])

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    const unsubStand = subscribeStandProfile(
      (data) => {
        setStandProfile(data)
        setIsStandLoading(false)
      },
      () => setIsStandLoading(false),
    )

    const unsubProducts = subscribeProducts(
      (items) => {
        setProducts(items)
        setIsProductsLoading(false)
      },
      () => setIsProductsLoading(false),
    )

    const unsubTransactions = subscribeTransactions((items) => {
      setTransactions(items)
    })

    return () => {
      unsubStand()
      unsubProducts()
      unsubTransactions()
    }
  }, [])

  const remainingMs = lastAdminAuthAt
    ? Math.max(0, ADMIN_GRACE_PERIOD_MS - (now - lastAdminAuthAt))
    : 0

  const financialSummary = useMemo(
    () => computeFinancialSummary(standProfile, transactions),
    [standProfile, transactions],
  )

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId)
    touchAdminSession(true)
  }

  return (
    <div className="min-h-dvh bg-[#F4F7FC] pb-28">
      {/* Header Gradient */}
      <header className="rucash-hero-gradient rounded-b-[32px] px-5 pt-6 pb-8 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
        <div className="mx-auto max-w-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#3B82F6] shadow-xs backdrop-blur-md">
              RuCash • Muslimahpreneur Day
            </span>
            <ConnectionStatusBadge />
          </div>

          <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[13px] font-medium text-[#526077]">
                {standProfile.className
                  ? `Kelas ${standProfile.className}`
                  : 'Pusat Kontrol Stand'}
              </p>
              <h1 className="mt-0.5 text-[24px] leading-[1.3] font-semibold text-[#0F172A]">
                {standProfile.standName || 'Dashboard RuCash'}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <div className="rucash-glass inline-flex items-center gap-1.5 rounded-full border border-white/80 px-3 py-1.5 text-[11px] font-medium text-[#0F172A]">
                <Database
                  className={`h-3.5 w-3.5 ${
                    isFirebaseConfigured ? 'text-[#22C55E]' : 'text-[#3B82F6]'
                  }`}
                />
                <span>
                  {isFirebaseConfigured ? 'Firestore Aktif' : 'Mode Lokal'}
                </span>
              </div>

              <div
                title="Sisa waktu sesi admin sebelum verifikasi ulang"
                className="rucash-glass inline-flex items-center gap-1.5 rounded-full border border-white/80 px-3 py-1.5 text-[11px] font-semibold text-[#0F172A] tabular-nums"
              >
                <Clock className="h-3.5 w-3.5 text-[#3B82F6]" />
                <span>{formatCountdown(remainingMs)}</span>
              </div>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rucash-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#526077]">
                  Total Pemasukan
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFF6FF] text-[#3B82F6]">
                  <Wallet className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-[20px] font-bold tracking-tight text-[#0F172A] tabular-nums sm:text-[22px]">
                {formatRupiah(financialSummary.totalRevenue)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#526077] tabular-nums">
                {financialSummary.completedCount} transaksi selesai
              </p>
            </div>

            <div className="rucash-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#526077]">
                  Saldo Kas Laci
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0FDF4] text-[#22C55E]">
                  <Coins className="h-4 w-4" />
                </span>
              </div>
              <p
                className={`mt-2 text-[20px] font-bold tracking-tight tabular-nums sm:text-[22px] ${
                  financialSummary.cashDrawerBalance < 0
                    ? 'text-rose-600'
                    : 'text-[#0F172A]'
                }`}
              >
                {formatRupiah(financialSummary.cashDrawerBalance)}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#526077] tabular-nums">
                Receh awal {formatRupiah(financialSummary.initialChangeFund)}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-2xl space-y-5 px-5 pt-5">
        {/* Internal Tabs */}
        <nav
          aria-label="Navigasi Dashboard"
          className="grid grid-cols-3 gap-2 rounded-full bg-white p-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.03)]"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = tab.id === activeTab
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-[12px] font-medium transition ${
                  isActive
                    ? 'bg-[#3B82F6] text-white shadow-[0_4px_12px_rgba(59,130,246,0.28)]'
                    : 'text-[#526077] hover:bg-slate-50 hover:text-[#0F172A]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Active Tab Content */}
        {activeTab === 'setup' && (
          <StandSetupTab
            standProfile={standProfile}
            isLoading={isStandLoading}
          />
        )}

        {activeTab === 'products' && (
          <MasterProductsTab
            products={products}
            standProfile={standProfile}
            isLoading={isProductsLoading}
          />
        )}

        {activeTab === 'report' && (
          <section className="rucash-card p-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FAF5FF] text-[#A855F7]">
                <FileBarChart2 className="h-5 w-5" />
              </div>
              <div>
                <span className="inline-block rounded-full bg-[#FAF5FF] px-2.5 py-0.5 text-[11px] font-medium text-[#A855F7]">
                  Segera Hadir • Fase 4
                </span>
                <h2 className="mt-1.5 text-[16px] font-semibold text-[#0F172A]">
                  Laporan Cash Flow &amp; Export PDF
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[#526077]">
                  Ringkasan keuangan real-time, rekapitulasi penjualan, daftar
                  barang sisa per penitip, backup JSON, dan cetak PDF A4 akan
                  dibangun setelah Mesin Kasir aktif.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Kontrol Sesi Ringkas */}
        <section className="rucash-card flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <span className="text-[12px] font-medium text-[#526077]">
            Kontrol Keamanan Sesi
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={lockDashboardNow}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3.5 py-1.5 text-[11px] font-semibold text-[#3B82F6] transition hover:bg-[#DBEAFE]"
            >
              <Lock className="h-3 w-3" />
              <span>Kunci Dashboard</span>
            </button>
            <button
              type="button"
              onClick={resetFullSession}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-1.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-100"
            >
              <LogOut className="h-3 w-3" />
              <span>Reset Sesi</span>
            </button>
          </div>
        </section>
      </main>

      {/* Floating CTA ke Mesin Kasir */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-5">
        <button
          type="button"
          onClick={() => navigate('/kasir')}
          className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-[#3B82F6] px-6 py-3.5 text-[14px] font-semibold text-white shadow-[0_12px_28px_rgba(59,130,246,0.38)] transition hover:bg-[#2563EB] active:scale-[0.98]"
        >
          <span>Buka Mesin Kasir</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
