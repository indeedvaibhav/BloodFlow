import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { getAccessToken, setAccessToken, setUnauthorizedListener } from "../lib/api/client"
import {
  getCurrentUser,
  getMyDonorProfile,
  logoutUser,
} from "../lib/api/endpoints"
import type { CurrentUser, DonorProfile } from "../lib/api/types"

export type WorkspaceMode = "requester" | "donor"

const WORKSPACE_MODE_KEY = "bloodflow.workspaceMode"

function readStoredMode(): WorkspaceMode {
  try {
    const val = sessionStorage.getItem(WORKSPACE_MODE_KEY)
    return val === "donor" ? "donor" : "requester"
  } catch {
    return "requester"
  }
}

type AuthContextValue = {
  user: CurrentUser | null
  donorProfile: DonorProfile | null
  donorProfileLoaded: boolean
  loading: boolean
  sessionExpired: boolean
  workspaceMode: WorkspaceMode
  setWorkspaceMode: (mode: WorkspaceMode) => void
  clearSessionExpired: () => void
  applyAuthenticatedSession: (user: CurrentUser, preferredMode?: WorkspaceMode) => Promise<void>
  refreshDonorProfile: () => Promise<DonorProfile | null>
  setDonorProfile: (profile: DonorProfile | null) => void
  updateUser: (user: CurrentUser) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [donorProfile, setDonorProfile] = useState<DonorProfile | null>(null)
  const [donorProfileLoaded, setDonorProfileLoaded] = useState(false)
  const [loading, setLoading] = useState(() => Boolean(getAccessToken()))
  const [sessionExpired, setSessionExpired] = useState(false)
  const [workspaceMode, setWorkspaceModeState] = useState<WorkspaceMode>(readStoredMode)

  const setWorkspaceMode = useCallback((mode: WorkspaceMode) => {
    setWorkspaceModeState(mode)
    try {
      sessionStorage.setItem(WORKSPACE_MODE_KEY, mode)
    } catch {
      // Ignore storage access errors
    }
  }, [])

  const clearSessionExpired = useCallback(() => setSessionExpired(false), [])

  const logout = useCallback(() => {
    logoutUser()
    setUser(null)
    setDonorProfile(null)
    setDonorProfileLoaded(false)
    setSessionExpired(false)
  }, [])

  const refreshDonorProfile = useCallback(async () => {
    try {
      const profile = await getMyDonorProfile()
      setDonorProfile(profile)
      setDonorProfileLoaded(true)
      return profile
    } catch {
      setDonorProfileLoaded(true)
      return null
    }
  }, [])

  const applyAuthenticatedSession = useCallback(
    async (authenticatedUser: CurrentUser, preferredMode?: WorkspaceMode) => {
      setUser(authenticatedUser)
      setSessionExpired(false)
      const profile = await refreshDonorProfile()
      if (preferredMode) {
        setWorkspaceMode(preferredMode)
      } else if (profile) {
        setWorkspaceMode("donor")
      } else {
        setWorkspaceMode("requester")
      }
    },
    [refreshDonorProfile, setWorkspaceMode],
  )

  useEffect(() => {
    setUnauthorizedListener(() => {
      setAccessToken(null)
      setUser(null)
      setDonorProfile(null)
      setDonorProfileLoaded(false)
      setSessionExpired(true)
    })
    return () => setUnauthorizedListener(null)
  }, [])

  useEffect(() => {
    const token = getAccessToken()
    if (!token) {
      setLoading(false)
      return
    }

    let cancelled = false
    getCurrentUser(true)
      .then(async (currentUser) => {
        if (cancelled) return
        setUser(currentUser)
        try {
          const profile = await getMyDonorProfile()
          if (!cancelled) {
            setDonorProfile(profile)
            setDonorProfileLoaded(true)
          }
        } catch {
          if (!cancelled) {
            setDonorProfileLoaded(true)
          }
        }
      })
      .catch(() => {
        if (cancelled) return
        setAccessToken(null)
        setUser(null)
        setDonorProfile(null)
        setDonorProfileLoaded(false)
        setSessionExpired(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const updateUser = useCallback((nextUser: CurrentUser) => {
    setUser(nextUser)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      donorProfile,
      donorProfileLoaded,
      loading,
      sessionExpired,
      workspaceMode,
      setWorkspaceMode,
      clearSessionExpired,
      applyAuthenticatedSession,
      refreshDonorProfile,
      setDonorProfile,
      updateUser,
      logout,
    }),
    [
      user,
      donorProfile,
      donorProfileLoaded,
      loading,
      sessionExpired,
      workspaceMode,
      setWorkspaceMode,
      clearSessionExpired,
      applyAuthenticatedSession,
      refreshDonorProfile,
      updateUser,
      logout,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider")
  return ctx
}
