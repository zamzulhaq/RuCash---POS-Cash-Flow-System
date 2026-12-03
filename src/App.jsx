import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import {
  CashierRouteGuard,
  DashboardRouteGuard,
  InitialAuthGate,
} from './components/RouteGuards'
import { AuthProvider } from './context/AuthContext'
import DashboardPage from './pages/DashboardPage'
import KasirPage from './pages/KasirPage'
import SetupOnboardingPage from './pages/SetupOnboardingPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <InitialAuthGate>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/setup"
              element={
                <DashboardRouteGuard>
                  <SetupOnboardingPage />
                </DashboardRouteGuard>
              }
            />
            <Route
              path="/dashboard"
              element={
                <DashboardRouteGuard>
                  <DashboardPage />
                </DashboardRouteGuard>
              }
            />
            <Route
              path="/kasir"
              element={
                <CashierRouteGuard>
                  <KasirPage />
                </CashierRouteGuard>
              }
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </InitialAuthGate>
      </AuthProvider>
    </BrowserRouter>
  )
}
