import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom"
import { AuthProvider, useAuth } from "./auth-context"
import { AppShell } from "../layouts/app-shell"
import { LandingPage } from "../features/landing/landing-page"
import { AuthPage } from "../features/auth/auth-page"
import { RequesterOverview } from "../features/dashboard/requester-overview"
import { DonorOverview } from "../features/dashboard/donor-overview"
import { CreateRequestPage } from "../features/requests/create-request-page"
import { MyRequestsPage } from "../features/requests/my-requests-page"
import { BrowseRequestsPage } from "../features/requests/browse-requests-page"
import { FindDonorsPage } from "../features/donors/find-donors-page"
import { MyOffersPage } from "../features/offers/my-offers-page"
import { ProfileSettingsPage } from "../features/profile/profile-settings-page"

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bf-app-bg)] text-[14px] text-[var(--bf-ink-muted)]">
        Loading your BloodFlow workspace…
      </div>
    )
  }

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search + location.hash)
    return <Navigate to={`/auth?next=${next}`} replace />
  }

  return <>{children}</>
}

function WorkspaceIndexRedirect() {
  const { workspaceMode } = useAuth()
  return (
    <Navigate
      to={workspaceMode === "donor" ? "/app/donor" : "/app/requester"}
      replace
    />
  )
}

export function AppRouter() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<WorkspaceIndexRedirect />} />
            <Route path="requester" element={<RequesterOverview />} />
            <Route path="donor" element={<DonorOverview />} />
            <Route path="requests" element={<MyRequestsPage />} />
            <Route path="requests/new" element={<CreateRequestPage />} />
            <Route path="requests/browse" element={<BrowseRequestsPage />} />
            <Route path="donors/search" element={<FindDonorsPage />} />
            <Route path="offers" element={<MyOffersPage />} />
            <Route path="profile" element={<ProfileSettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
