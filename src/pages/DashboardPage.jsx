import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  Clock,
  Database,
  FileBarChart2,
  Home,
  Lock,
  LogOut,
  Package,
  ShoppingBag,
  SlidersHorizontal,
} from 'lucide-react'
import ConnectionStatusBadge from '../components/ConnectionStatusBadge'
import CashFlowReportTab from '../components/dashboard/CashFlowReportTab'
import DashboardHomeTab from '../components/dashboard/DashboardHomeTab'
import MasterProductsTab from '../components/dashboard/MasterProductsTab'
import PrintableCashFlowReport from '../components/dashboard/PrintableCashFlowReport'
import StandSetupTab from '../components/dashboard/StandSetupTab'
import { ADMIN_GRACE_PERIOD_MS, useAuth } from '../context/useAuth'
import { buildCashFlowReport } from '../lib/cashflow'
import { isFirebaseConfigured } from '../lib/firebase'
import {
  DEFAULT_STAND_PROFILE,
  isStandProfileComplete,
  subscribeProducts,
  subscribeStandProfile,
  subscribeTransactions,
} from '../lib/firestoreService'

const TAB_TITLES = {
  home: 'Ringkasan Stand',
  products: 'Master Produk',
  report: 'Laporan Cash Flow',
  setup: 'Setup Stand & Modal',
}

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

  const [activeTab, setActiveTab] = useState('home')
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

  const cashFlowReport = useMemo(
    () => buildCashFlowReport(standProfile, products, transactions),
    [standProfile, products, transactions],
  )

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId)
    touchAdminSession(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Wajib selesaikan onboarding /setup jika profil stand belum lengkap
  if (!isStandLoading && !isStandProfileComplete(standProfile)) {
    return <Navigate to="/setup" replace />
  }

  return (
    <>
      <div className="no-print min-h-dvh bg-[#F4F7FC] pb-28">
        {/* Compact Glassmorphism Header */}
        <header className="rucash-hero-gradient rounded-b-[30px] px-5 pt-5 pb-6 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
          <div className="mx-auto max-w-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#3B82F6] shadow-xs backdrop-blur-md">
                RuCash • Muslimahpreneur Day
              </span>
              <ConnectionStatusBadge compact />
            </div>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[12px] font-medium text-[#526077]">
                  {TAB_TITLES[activeTab]}
                  {standProfile.className ? ` • ${standProfile.className}` : ''}
                </p>
                <h1 className="mt-0.5 text-[22px] leading-[1.3] font-semibold text-[#0F172A] sm:text-[24px]">
                  {standProfile.standName || 'Dashboard RuCash'}
                </h1>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="rucash-glass inline-flex items-center gap-1 rounded-full border border-white/80 px-2.5 py-1 text-[11px] font-medium text-[#0F172A]">
                  <Database
                    className={`h-3 w-3 ${
                      isFirebaseConfigured ? 'text-[#22C55E]' : 'text-[#3B82F6]'
                    }`}
                  />
                  <span>{isFirebaseConfigured ? 'Sync' : 'Lokal'}</span>
                </div>

                <div
                  title="Sisa waktu sesi admin sebelum verifikasi ulang"
                  className="rucash-glass inline-flex items-center gap-1 rounded-full border border-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] tabular-nums"
                >
                  <Clock className="h-3 w-3 text-[#3B82F6]" />
                  <span>{formatCountdown(remainingMs)}</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Active Tab Content */}
        <main className="mx-auto max-w-2xl space-y-5 px-4 pt-5 sm:px-5">
          {activeTab === 'home' && (
            <DashboardHomeTab
              standProfile={standProfile}
              transactions={transactions}
              report={cashFlowReport}
              onGoToProducts={() => handleSelectTab('products')}
              onGoToReport={() => handleSelectTab('report')}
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
            <CashFlowReportTab
              standProfile={standProfile}
              products={products}
              transactions={transactions}
              report={cashFlowReport}
            />
          )}

          {activeTab === 'setup' && (
            <div className="space-y-4">
              <StandSetupTab
                standProfile={standProfile}
                isLoading={isStandLoading}
                requireIdentity
              />

              {/* Kontrol Keamanan Sesi */}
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
            </div>
          )}
        </main>

        {/* Fixed Bottom Navigation Bar + Elevated Center Kasir FAB */}
        <nav
          aria-label="Navigasi Utama Dashboard"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 shadow-[0_-8px_28px_rgba(15,23,42,0.06)] backdrop-blur-md"
        >
          <div className="mx-auto grid max-w-2xl grid-cols-5 items-end px-2 pt-2">
            {/* 1. Home */}
            <button
              type="button"
              onClick={() => handleSelectTab('home')}
              className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition ${
                activeTab === 'home'
                  ? 'text-[#3B82F6]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Home
                className={`h-5 w-5 ${
                  activeTab === 'home' ? 'stroke-[2.4]' : 'stroke-[1.9]'
                }`}
              />
              <span>Home</span>
            </button>

            {/* 2. Produk */}
            <button
              type="button"
              onClick={() => handleSelectTab('products')}
              className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition ${
                activeTab === 'products'
                  ? 'text-[#3B82F6]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Package
                className={`h-5 w-5 ${
                  activeTab === 'products' ? 'stroke-[2.4]' : 'stroke-[1.9]'
                }`}
              />
              <span>Produk</span>
            </button>

            {/* 3. Elevated Center FAB: Kasir */}
            <div className="flex flex-col items-center justify-end pb-1">
              <button
                type="button"
                onClick={() => navigate('/kasir')}
                aria-label="Buka Mesin Kasir"
                className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-[#3B82F6] text-white shadow-[0_10px_24px_rgba(59,130,246,0.42)] ring-4 ring-[#F4F7FC] transition hover:bg-[#2563EB] active:scale-95"
              >
                <ShoppingBag className="h-6 w-6" />
              </button>
              <span className="mt-1 text-[11px] font-semibold text-[#3B82F6]">
                Kasir
              </span>
            </div>

            {/* 4. Laporan */}
            <button
              type="button"
              onClick={() => handleSelectTab('report')}
              className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition ${
                activeTab === 'report'
                  ? 'text-[#3B82F6]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <FileBarChart2
                className={`h-5 w-5 ${
                  activeTab === 'report' ? 'stroke-[2.4]' : 'stroke-[1.9]'
                }`}
              />
              <span>Laporan</span>
            </button>

            {/* 5. Setup */}
            <button
              type="button"
              onClick={() => handleSelectTab('setup')}
              className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition ${
                activeTab === 'setup'
                  ? 'text-[#3B82F6]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <SlidersHorizontal
                className={`h-5 w-5 ${
                  activeTab === 'setup' ? 'stroke-[2.4]' : 'stroke-[1.9]'
                }`}
              />
              <span>Setup</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Dokumen Cetak Resmi A4 (hanya tampil saat @media print) */}
      <PrintableCashFlowReport
        standProfile={standProfile}
        report={cashFlowReport}
      />
    </>
  )
}
