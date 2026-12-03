import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Home,
  Info,
  Lock,
  LogOut,
  Package,
  ShoppingBag,
  SlidersHorizontal,
  Store,
} from 'lucide-react'
import ConnectionStatusBadge from '../components/ConnectionStatusBadge'
import CashFlowReportTab from '../components/dashboard/CashFlowReportTab'
import DashboardHomeTab from '../components/dashboard/DashboardHomeTab'
import MasterProductsTab from '../components/dashboard/MasterProductsTab'
import PrintableCashFlowReport from '../components/dashboard/PrintableCashFlowReport'
import StandSetupTab from '../components/dashboard/StandSetupTab'
import TransactionHistoryModal from '../components/kasir/TransactionHistoryModal'
import { ADMIN_GRACE_PERIOD_MS, useAuth } from '../context/useAuth'
import { buildCashFlowReport, computeSoldQtyByProduct } from '../lib/cashflow'
import {
  DEFAULT_STAND_PROFILE,
  isStandProfileComplete,
  subscribeProducts,
  subscribeStandProfile,
  subscribeTransactions,
} from '../lib/firestoreService'

function formatCompactCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}m ${seconds}d`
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
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)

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

  const soldQtyByProduct = useMemo(
    () => computeSoldQtyByProduct(transactions),
    [transactions],
  )

  const cashFlowReport = useMemo(
    () => buildCashFlowReport(standProfile, products, transactions),
    [standProfile, products, transactions],
  )

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId)
    touchAdminSession(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!isStandLoading && !isStandProfileComplete(standProfile)) {
    return <Navigate to="/setup" replace />
  }

  return (
    <>
      <div className="no-print min-h-dvh bg-bg-app pb-28">
        <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-5 pt-5">
          {/* Stitch Minimalist Top Bar */}
          <header className="flex items-center justify-between gap-2">
            <div className="shadow-soft inline-flex min-w-0 items-center gap-2 rounded-full bg-surface py-1.5 pr-3 pl-1.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                <Store className="h-4 w-4" />
              </span>
              <span className="truncate text-[12px] font-semibold text-text-main">
                {standProfile.standName || 'RuCash Stand'}
              </span>
              <span
                title="Sisa waktu sesi admin"
                className="shrink-0 rounded-full bg-surface-tint px-2 py-0.5 text-[11px] font-semibold text-primary-dark tabular-nums"
              >
                {formatCompactCountdown(remainingMs)}
              </span>
            </div>

            <ConnectionStatusBadge compact />
          </header>

          {/* Main Active Tab Content */}
          <main className="flex flex-1 flex-col gap-4">
            {activeTab === 'home' && (
              <DashboardHomeTab
                standProfile={standProfile}
                transactions={transactions}
                report={cashFlowReport}
                onGoToProducts={() => handleSelectTab('products')}
                onOpenHistory={() => setIsHistoryOpen(true)}
              />
            )}

            {activeTab === 'products' && (
              <MasterProductsTab
                products={products}
                standProfile={standProfile}
                soldQtyByProduct={soldQtyByProduct}
                isLoading={isProductsLoading}
              />
            )}

            {activeTab === 'report' && (
              <CashFlowReportTab
                standProfile={standProfile}
                products={products}
                transactions={transactions}
                report={cashFlowReport}
                onOpenHistory={() => setIsHistoryOpen(true)}
              />
            )}

            {activeTab === 'setup' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1 pt-1">
                  <h1 className="text-[28px] leading-[34px] font-extrabold tracking-tight text-text-main">
                    Pengaturan Stand
                  </h1>
                  <p className="text-[12px] font-medium text-text-muted">
                    Perbarui identitas stand, petugas, atau nominal modal awal
                  </p>
                </div>

                <StandSetupTab
                  standProfile={standProfile}
                  isLoading={isStandLoading}
                  requireIdentity
                />

                {/* Keamanan & Sesi */}
                <article className="rucash-card flex items-center justify-between gap-2 p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-error-surface text-on-error-surface">
                      <Lock className="h-4.5 w-4.5" />
                    </span>
                    <div className="flex flex-col">
                      <span className="text-[14px] font-bold text-text-main">
                        Kunci Akses Admin
                      </span>
                      <span className="text-[12px] font-medium text-text-muted">
                        Akhiri sesi admin atau reset kunci
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={lockDashboardNow}
                      className="rounded-full bg-error-surface px-3 py-1.5 text-[12px] font-semibold text-on-error-surface"
                    >
                      Kunci
                    </button>
                    <button
                      type="button"
                      onClick={resetFullSession}
                      aria-label="Reset sesi penuh"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-app text-text-muted hover:text-error"
                    >
                      <LogOut className="h-4 w-4" />
                    </button>
                  </div>
                </article>

                {/* Tentang Aplikasi */}
                <article className="rucash-card flex items-center justify-between gap-2 p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary-dark">
                      <Info className="h-4.5 w-4.5" />
                    </span>
                    <div className="flex flex-col">
                      <span className="text-[14px] font-bold text-text-main">
                        Tentang Aplikasi
                      </span>
                      <span className="text-[11px] font-medium text-text-muted">
                        © 2026 RuCash • Developed by Azzam Khalifatulhaq
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-bg-app px-2.5 py-1 text-[11px] font-semibold text-text-muted">
                    v1.0
                  </span>
                </article>
              </div>
            )}
          </main>
        </div>

        {/* Fixed Bottom Navigation Bar + Elevated Center Kasir FAB */}
        <nav
          aria-label="Navigasi Utama Dashboard"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface/95 shadow-float backdrop-blur-md"
        >
          <div className="mx-auto grid max-w-md grid-cols-5 items-end px-2 pt-2">
            {/* 1. Home */}
            <button
              type="button"
              onClick={() => handleSelectTab('home')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[11px] font-semibold transition ${
                activeTab === 'home'
                  ? 'bg-dark-surface text-on-dark-surface'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <Home className="h-4.5 w-4.5" />
              <span>Home</span>
            </button>

            {/* 2. Produk */}
            <button
              type="button"
              onClick={() => handleSelectTab('products')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[11px] font-semibold transition ${
                activeTab === 'products'
                  ? 'bg-dark-surface text-on-dark-surface'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <Package className="h-4.5 w-4.5" />
              <span>Produk</span>
            </button>

            {/* 3. Elevated Center FAB: Kasir */}
            <div className="flex flex-col items-center justify-end pb-0.5">
              <button
                type="button"
                onClick={() => navigate('/kasir')}
                aria-label="Buka Mesin Kasir"
                className="shadow-float -mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-on-primary ring-4 ring-bg-app transition hover:bg-primary-light active:scale-95"
              >
                <ShoppingBag className="h-6 w-6 stroke-[2.2]" />
              </button>
              <span className="mt-1 text-[11px] font-bold text-primary-dark">
                Kasir
              </span>
            </div>

            {/* 4. Laporan */}
            <button
              type="button"
              onClick={() => handleSelectTab('report')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[11px] font-semibold transition ${
                activeTab === 'report'
                  ? 'bg-dark-surface text-on-dark-surface'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <BarChart3 className="h-4.5 w-4.5" />
              <span>Laporan</span>
            </button>

            {/* 5. Setup */}
            <button
              type="button"
              onClick={() => handleSelectTab('setup')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[11px] font-semibold transition ${
                activeTab === 'setup'
                  ? 'bg-dark-surface text-on-dark-surface'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <SlidersHorizontal className="h-4.5 w-4.5" />
              <span>Setup</span>
            </button>
          </div>
        </nav>

        {/* Shared Riwayat Mutasi Modal (Edit, Void, Hapus) */}
        {isHistoryOpen && (
          <TransactionHistoryModal
            transactions={transactions}
            products={products}
            standName={standProfile.standName}
            backLabel="← Dashboard"
            onClose={() => setIsHistoryOpen(false)}
          />
        )}
      </div>

      {/* Dokumen Cetak Resmi A4 (hanya tampil saat @media print) */}
      <PrintableCashFlowReport
        standProfile={standProfile}
        report={cashFlowReport}
      />
    </>
  )
}
