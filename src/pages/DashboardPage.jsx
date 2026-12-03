import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Clock,
  Database,
  FileBarChart2,
  Lock,
  LogOut,
  Package,
  Store,
  Wallet,
} from 'lucide-react'
import ConnectionStatusBadge from '../components/ConnectionStatusBadge'
import { ADMIN_GRACE_PERIOD_MS, useAuth } from '../context/useAuth'
import { isFirebaseConfigured } from '../lib/firebase'

const TABS = [
  {
    id: 'setup',
    label: 'Setup Stand',
    icon: Store,
    badgeBg: 'bg-[#EFF6FF]',
    badgeColor: 'text-[#3B82F6]',
    description:
      'Konfigurasi identitas stand, modal kembalian awal, biaya dekorasi, dan modal jualan akan hadir di fase berikutnya.',
  },
  {
    id: 'products',
    label: 'Master Produk',
    icon: Package,
    badgeBg: 'bg-[#F0FDF4]',
    badgeColor: 'text-[#22C55E]',
    description:
      'Pengelolaan produk Milik Stand dan Barang Titipan beserta stok awal, harga setor, dan margin akan hadir di fase berikutnya.',
  },
  {
    id: 'report',
    label: 'Cash Flow',
    icon: FileBarChart2,
    badgeBg: 'bg-[#FAF5FF]',
    badgeColor: 'text-[#A855F7]',
    description:
      'Ringkasan keuangan real-time, rekap penjualan, barang sisa per penitip, dan export PDF laporan siap cetak akan hadir di fase berikutnya.',
  },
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

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const remainingMs = lastAdminAuthAt
    ? Math.max(0, ADMIN_GRACE_PERIOD_MS - (now - lastAdminAuthAt))
    : 0

  const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0]
  const CurrentTabIcon = currentTab.icon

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

          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-[13px] font-medium text-[#526077]">
                Pusat Kontrol Stand
              </p>
              <h1 className="mt-0.5 text-[24px] leading-[1.3] font-semibold text-[#0F172A]">
                Dashboard Admin
              </h1>
            </div>

            <div className="rucash-glass inline-flex items-center gap-1.5 rounded-full border border-white/80 px-3 py-1.5 text-[11px] font-medium text-[#0F172A]">
              <Database
                className={`h-3.5 w-3.5 ${
                  isFirebaseConfigured ? 'text-[#22C55E]' : 'text-[#3B82F6]'
                }`}
              />
              <span>
                {isFirebaseConfigured
                  ? 'Firestore Aktif'
                  : 'Firestore Placeholder'}
              </span>
            </div>
          </div>

          {/* KPI Preview Cards */}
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
              <p className="mt-2 text-[22px] font-bold tracking-tight text-[#0F172A] tabular-nums">
                Rp 0
              </p>
              <p className="mt-0.5 text-[11px] text-[#526077]">
                Placeholder Fase 1
              </p>
            </div>

            <div className="rucash-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#526077]">
                  Sisa Sesi Admin
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0FDF4] text-[#22C55E]">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-[22px] font-bold tracking-tight text-[#0F172A] tabular-nums">
                {formatCountdown(remainingMs)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#526077]">
                Auto-refresh tiap interaksi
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

        {/* Active Tab Placeholder Card */}
        <section className="rucash-card p-6">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${currentTab.badgeBg} ${currentTab.badgeColor}`}
            >
              <CurrentTabIcon className="h-5 w-5" />
            </div>
            <div>
              <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-[#526077]">
                Placeholder Tab • Fase 1
              </span>
              <h2 className="mt-1.5 text-[16px] font-semibold text-[#0F172A]">
                {currentTab.label}
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-[#526077]">
                {currentTab.description}
              </p>
            </div>
          </div>
        </section>

        {/* Panel Uji Keamanan Sesi & Routing */}
        <section className="rucash-card p-5">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">
            Pengujian Keamanan &amp; Timeout
          </h2>
          <p className="mt-1 text-[13px] text-[#526077]">
            Gunakan tombol di bawah untuk menguji modal verifikasi timeout (&gt;
            5 menit) atau layar kunci awal tanpa harus menunggu 5 menit penuh.
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={lockDashboardNow}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-4 py-2 text-[12px] font-semibold text-[#3B82F6] transition hover:bg-[#DBEAFE]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Simulasikan Timeout (&gt;5 mnt)</span>
            </button>

            <button
              type="button"
              onClick={resetFullSession}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-4 py-2 text-[12px] font-semibold text-rose-600 transition hover:bg-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Reset Sesi Awal</span>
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
