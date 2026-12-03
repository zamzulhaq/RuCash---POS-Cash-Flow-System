import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import ConnectionStatusBadge from '../components/ConnectionStatusBadge'
import StandSetupTab from '../components/dashboard/StandSetupTab'
import {
  DEFAULT_STAND_PROFILE,
  subscribeStandProfile,
} from '../lib/firestoreService'

export default function SetupOnboardingPage() {
  const navigate = useNavigate()
  const [standProfile, setStandProfile] = useState(DEFAULT_STAND_PROFILE)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const unsub = subscribeStandProfile(
      (data) => {
        setStandProfile(data)
        setIsLoading(false)
      },
      () => setIsLoading(false),
    )
    return () => unsub()
  }, [])

  return (
    <div className="min-h-dvh bg-bg-app">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-5 pt-5 pb-10">
        {/* Minimalist Onboarding Header */}
        <header className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-tint px-3 py-1.5 text-[12px] font-semibold text-primary-dark">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Setup Awal Stand</span>
          </span>

          <ConnectionStatusBadge compact />
        </header>

        {/* Expressive Title */}
        <div className="flex flex-col gap-1 pt-1">
          <h1 className="text-[28px] leading-[34px] font-extrabold tracking-tight text-text-main">
            Langkah Awal: Lengkapi Identitas &amp; Modal Stand
          </h1>
          <p className="text-[14px] font-medium text-text-muted">
            Lengkapi identitas stand dan modal awal sebelum masuk ke Dashboard.
          </p>
        </div>

        {/* Form Content */}
        <main className="flex-1">
          <StandSetupTab
            standProfile={standProfile}
            isLoading={isLoading}
            requireIdentity
            submitLabel="Simpan & Masuk ke Dashboard →"
            onSaved={() => navigate('/dashboard', { replace: true })}
          />
        </main>
      </div>
    </div>
  )
}
