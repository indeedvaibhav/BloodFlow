import { useState } from "react"
import { NavLink, Outlet, useNavigate } from "react-router-dom"
import {
  ClipboardList,
  HeartHandshake,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
  Users,
  X,
} from "lucide-react"
import { useAuth, type WorkspaceMode } from "../app/auth-context"
import { BloodFlowLogo } from "../components/bloodflow-logo"
import { formatBloodType } from "../lib/blood"

type NavItem = {
  label: string
  to: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  end?: boolean
}

const requesterNav: NavItem[] = [
  { label: "Overview", to: "/app/requester", icon: LayoutGrid, end: true },
  { label: "Find donors", to: "/app/donors/search", icon: Users },
  { label: "My requests", to: "/app/requests", icon: ClipboardList },
  { label: "Offers", to: "/app/requests?view=offers", icon: HeartHandshake },
  { label: "Profile", to: "/app/profile", icon: User },
]

const donorNav: NavItem[] = [
  { label: "Overview", to: "/app/donor", icon: LayoutGrid, end: true },
  { label: "Browse requests", to: "/app/requests/browse", icon: Search },
  { label: "My offers", to: "/app/offers", icon: HeartHandshake },
  { label: "Donor profile", to: "/app/profile#donor", icon: User },
  { label: "Settings", to: "/app/profile", icon: Settings },
]

function SidebarContent({
  mode,
  onSwitchMode,
  onNavigate,
  onLogout,
  userName,
  userSubtitle,
}: {
  mode: WorkspaceMode
  onSwitchMode: (mode: WorkspaceMode) => void
  onNavigate?: () => void
  onLogout: () => void
  userName: string
  userSubtitle: string
}) {
  const navItems = mode === "donor" ? donorNav : requesterNav

  return (
    <div className="flex h-full flex-col bg-[#240D13] text-[#F7EEE6]">
      <div className="flex items-center justify-between px-5 pt-6 pb-5">
        <NavLink
          to={mode === "donor" ? "/app/donor" : "/app/requester"}
          onClick={onNavigate}
          className="rounded-md focus-visible:outline-2 focus-visible:outline-[#E53942]"
        >
          <BloodFlowLogo tone="light" size="md" />
        </NavLink>
      </div>

      {/* Workspace mode switcher (UI navigation preference only; backend enforces all authz) */}
      <div className="px-4 pb-4">
        <div
          className="grid grid-cols-2 rounded-lg border border-[#44292F] bg-[#190C10] p-1"
          role="group"
          aria-label="Workspace view"
        >
          <button
            type="button"
            onClick={() => onSwitchMode("requester")}
            className={`rounded-md px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
              mode === "requester"
                ? "bg-[#4A1C24] text-[#F7EEE6]"
                : "text-[#C9B4AC] hover:text-[#F7EEE6]"
            }`}
          >
            Requester
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode("donor")}
            className={`rounded-md px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
              mode === "donor"
                ? "bg-[#4A1C24] text-[#F7EEE6]"
                : "text-[#C9B4AC] hover:text-[#F7EEE6]"
            }`}
          >
            Donor
          </button>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3" aria-label="Application navigation">
        {navItems.map((item) => {
          const Icon = item.icon
          const hasQuery = item.to.includes("?")
          const hasHash = item.to.includes("#")
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) => {
                const active = isActive && !hasQuery && !hasHash
                return `flex items-center gap-3 rounded-[10px] border px-3 py-2.5 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#E53942] ${
                  active
                    ? "border-[#7E2932] bg-[#3A161E] text-[#FFFFFF]"
                    : "border-transparent text-[#C9B4AC] hover:bg-[#31181F] hover:text-[#F7EEE6]"
                }`
              }}
            >
              <Icon size={17} className="shrink-0 opacity-90" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="mt-auto border-t border-[#3E2027] px-4 py-4">
        <div className="min-w-0 px-1">
          <p className="truncate text-[14px] font-semibold text-[#F7EEE6]">
            {userName}
          </p>
          <p className="truncate text-[12px] text-[#C9B4AC]">{userSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] font-medium text-[#C9B4AC] transition-colors hover:bg-[#31181F] hover:text-[#F7EEE6]"
        >
          <LogOut size={15} />
          <span>Log out</span>
        </button>
      </div>
    </div>
  )
}

export function AppShell() {
  const { user, donorProfile, workspaceMode, setWorkspaceMode, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleSwitchMode = (mode: WorkspaceMode) => {
    setWorkspaceMode(mode)
    setMobileOpen(false)
    navigate(mode === "donor" ? "/app/donor" : "/app/requester")
  }

  const handleLogout = () => {
    logout()
    setMobileOpen(false)
    navigate("/", { replace: true })
  }

  const userName = user?.name ?? "BloodFlow account"
  const userSubtitle =
    workspaceMode === "donor"
      ? donorProfile
        ? `${formatBloodType(donorProfile.bloodType)} Voluntary Donor`
        : "Donor profile incomplete"
      : "Requester account"

  return (
    <div className="min-h-screen bg-[var(--bf-app-bg)] text-[var(--bf-ink)] lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-[252px] shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent
          mode={workspaceMode}
          onSwitchMode={handleSwitchMode}
          onLogout={handleLogout}
          userName={userName}
          userSubtitle={userSubtitle}
        />
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#3E2027] bg-[#240D13] px-4 lg:hidden">
        <NavLink
          to={workspaceMode === "donor" ? "/app/donor" : "/app/requester"}
          className="rounded-md"
        >
          <BloodFlowLogo tone="light" size="sm" />
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-[#F7EEE6] hover:bg-[#3A161E]"
        >
          <Menu size={20} />
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#10090b]/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-[272px] max-w-[82vw] flex-col">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-3 z-20 rounded-lg p-1.5 text-[#C9B4AC] hover:bg-[#3A161E] hover:text-white"
            >
              <X size={18} />
            </button>
            <SidebarContent
              mode={workspaceMode}
              onSwitchMode={handleSwitchMode}
              onNavigate={() => setMobileOpen(false)}
              onLogout={handleLogout}
              userName={userName}
              userSubtitle={userSubtitle}
            />
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
        <div className="mx-auto max-w-[1120px]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
