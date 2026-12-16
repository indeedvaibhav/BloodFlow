import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Droplet,
  Heart,
  LoaderCircle,
  MapPin,
  Menu,
  Plus,
  ShieldCheck,
  X,
  UserRound,
} from "lucide-react"

import { BloodRequestDialog } from "@/components/blood-request-dialog"
import { DonorSignupDialog } from "@/components/donor-signup-dialog"
import { LoginDialog } from "@/components/login-dialog"
import { MyOffersDialog } from "@/components/my-offers-dialog"
import { MyRequestsDialog } from "@/components/my-requests-dialog"
import { OpenRequestsDialog } from "@/components/open-requests-dialog"
import { ProfileDialog } from "@/components/profile-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  getCurrentUser,
  logout,
  searchDonors,
  type BloodType,
  type DonorProfile,
} from "@/lib/api"

import "./App.css"

const HeroPulse = lazy(() =>
  import("@/components/hero-pulse").then((module) => ({ default: module.HeroPulse })),
)
gsap.registerPlugin(useGSAP)

function App() {
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [bloodType, setBloodType] = useState<BloodType>("O_POSITIVE")
  const [searchResults, setSearchResults] = useState<DonorProfile[]>([])
  const [searchError, setSearchError] = useState("")
  const [searchLoading, setSearchLoading] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const [donorSignupOpen, setDonorSignupOpen] = useState(false)
  const [userName, setUserName] = useState("")
  const heroRef = useRef<HTMLElement>(null)
  const [bloodRequestOpen, setBloodRequestOpen] = useState(false)
  const [myRequestsOpen, setMyRequestsOpen] = useState(false)
  const [openRequestsOpen, setOpenRequestsOpen] = useState(false)
  const [myOffersOpen, setMyOffersOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [donorPageNumber, setDonorPageNumber] = useState(0)
  const [donorTotalPages, setDonorTotalPages] = useState(0)

async function loadMoreDonors() {
  if (searchLoading || donorPageNumber + 1 >= donorTotalPages) return

  setSearchError("")
  setSearchLoading(true)

  try {
    const page = await searchDonors(
      bloodType,
      city.trim(),
      state.trim(),
      donorPageNumber + 1,
    )

    setSearchResults((current) => [...current, ...page.content])
    setDonorPageNumber(page.number)
    setDonorTotalPages(page.totalPages)
  } catch (cause) {
    setSearchError(
      cause instanceof Error ? cause.message : "Could not load more donors.",
    )
  } finally {
    setSearchLoading(false)
  }
}
  useEffect(() => {
  if (!sessionStorage.getItem("bloodflow.accessToken")) return

  let active = true

  getCurrentUser()
    .then((user) => {
      if (active) setUserName(user.name)
    })
    .catch(() => {
      if (active) {
        logout()
        setUserName("")
      }
    })

  return () => {
    active = false
  }
}, [])
  function openProfile() {
  setMenuOpen(false)
  setAccountOpen(false)
  setProfileOpen(true)
}
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } })

      intro
        .from(".nav-enter", { y: -18, opacity: 0, duration: 0.65 })
        .from(
          ".hero-kicker, .hero-title, .hero-copy, .hero-actions",
          { y: 24, opacity: 0, duration: 0.7, stagger: 0.12 },
          "-=0.25",
        )
        .from(".flow-choice", { y: 18, opacity: 0, duration: 0.55, stagger: 0.1 }, "-=0.2")
    },
    { scope: heroRef },
  )

  async function submitSearch(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  setSearchError("")
  setSearchResults([])
  setDonorPageNumber(0)
  setDonorTotalPages(0)

  if (!sessionStorage.getItem("bloodflow.accessToken")) {
    setSearchError("Log in first, then search for nearby donors.")
    setLoginOpen(true)
    return
  }

  setSearchLoading(true)

  try {
    const page = await searchDonors(
      bloodType,
      city.trim(),
      state.trim(),
      0,
    )

    setSearchResults(page.content)
    setDonorPageNumber(page.number)
    setDonorTotalPages(page.totalPages)
  } catch (cause) {
    setSearchError(
      cause instanceof Error ? cause.message : "Could not search right now.",
    )
  } finally {
    setSearchLoading(false)
  }
}

  function openLogin() {
    setMenuOpen(false)
    setAccountOpen(false)
    setLoginOpen(true)
  }

  function openDonorSignup() {
    setMenuOpen(false)
    setAccountOpen(false)
    setDonorSignupOpen(true)
  }

  return (
    <main
      ref={heroRef}
      className="bloodflow-app relative isolate min-h-screen overflow-x-clip bg-[#fbf8f5] text-[#171717]"
    >
      <Suspense fallback={null}><HeroPulse /></Suspense>
      <header className="nav-enter bf-nav relative z-20 mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 sm:px-8 lg:px-14">
        <a href="#" className="flex items-center gap-3" aria-label="BloodFlow home">
          <span className="brand-mark">
            <Heart size={19} fill="currentColor" strokeWidth={2.2} />
          </span>
          <span className="text-lg font-semibold tracking-[-0.05em]">
            bloodflow<span className="text-[#f04438]">.</span>
          </span>
        </a>

        <nav className="hidden items-center gap-8 text-sm text-[#69645f] lg:flex">
          <a className="nav-link" href="#how-it-works">
            How it works
          </a>
          <a className="nav-link" href="#community">
            Our community
          </a>
          <a className="nav-link" href="#about">
            About us
          </a>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <div className="relative">
            <Button
              variant="ghost"
              onClick={() => setAccountOpen((value) => !value)}
              aria-expanded={accountOpen}
              className="rounded-full px-4 text-sm"
            >
              <UserRound className="mr-2 size-4 text-[#762326]" />
              {userName || "Account"}
              <ChevronDown className={`ml-1 size-4 transition-transform ${accountOpen ? "rotate-180" : ""}`} />
            </Button>
            {accountOpen && (
              <div className="bf-account-menu absolute right-0 top-[calc(100%+0.65rem)] z-30 w-56 rounded-2xl border border-black/10 bg-[#fffdfa] p-2 shadow-xl">
                {userName ? (
                  <>
                    <Button variant="ghost" onClick={openProfile} className="w-full justify-start rounded-xl">My donor profile</Button>
                    <Button variant="ghost" onClick={() => { setAccountOpen(false); setMyRequestsOpen(true) }} className="w-full justify-start rounded-xl">My blood requests</Button>
                    <Button variant="ghost" onClick={() => { setAccountOpen(false); setMyOffersOpen(true) }} className="w-full justify-start rounded-xl">My donation offers</Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" onClick={openLogin} className="w-full justify-start rounded-xl">Log in</Button>
                    <Button variant="ghost" onClick={openDonorSignup} className="w-full justify-start rounded-xl">Create donor account</Button>
                  </>
                )}
              </div>
            )}
          </div>
          <Button
            onClick={userName ? openProfile : openDonorSignup}
            className="rounded-full bg-[#f04438] px-5 text-sm text-white shadow-sm hover:bg-[#d9362b]"
          >
            {userName ? "My profile" : "Get started"} <ArrowUpRight className="ml-1 size-4" />
          </Button>
        </div>

        <button
          className="rounded-full border border-black/10 p-2 lg:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {menuOpen && (
          <div className="absolute left-4 right-4 top-[72px] rounded-2xl border border-black/5 bg-white p-4 shadow-xl lg:hidden">
            <a
              className="block rounded-xl px-3 py-3 text-sm"
              href="#how-it-works"
              onClick={() => setMenuOpen(false)}
            >
              How it works
            </a>
            <a
              className="block rounded-xl px-3 py-3 text-sm"
              href="#community"
              onClick={() => setMenuOpen(false)}
            >
              Our community
            </a>
            <Button
              onClick={openLogin}
              variant="outline"
              className="mt-2 w-full rounded-xl"
            >
              {userName || "Log in"}
            </Button>
            <Button
              onClick={openDonorSignup}
              className="mt-2 w-full rounded-xl bg-[#f04438] text-white"
            >
              Become a donor
            </Button>
            <Button
  variant="outline"
  onClick={() => {
    setMenuOpen(false)
    setMyRequestsOpen(true)
  }}
  className="mt-2 w-full rounded-xl"
>
  My requests
</Button>
            <Button
              variant="outline"
              onClick={() => { setMenuOpen(false); setMyOffersOpen(true) }}
              className="mt-2 w-full rounded-xl"
            >
              My offers
            </Button>
          </div>
        )}
      </header>

      <section className="bf-hero hero-stage relative mx-auto flex max-w-[1440px] flex-col justify-center px-5 pb-14 pt-16 sm:px-8 sm:pt-24 lg:min-h-[min(790px,calc(100svh-84px))] lg:px-14 lg:pb-24">
        <div className="bf-hero-copy relative z-10 max-w-[900px]">
          <div className="hero-kicker bf-eyebrow mb-8 inline-flex items-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.24em] text-[#762326]">
            <span className="bf-eyebrow-line" aria-hidden="true" />The blood donation network
          </div>
          <h1 className="hero-title bf-title max-w-[980px] text-[clamp(4.4rem,10vw,9.4rem)] font-semibold leading-[0.82] tracking-[-0.095em]">
            Life flows
            <br />
            <span className="hero-title-accent">between us.</span>
          </h1>
          <p className="hero-copy bf-intro mt-8 max-w-[530px] text-base leading-7 text-[#716c66] sm:mt-10 sm:text-lg sm:leading-8">
            BloodFlow brings people who need blood together with nearby donors. Because help should never feel out of reach.
          </p>

          <nav aria-label="Blood donation actions" className="hero-actions bf-action-bar mt-9 flex flex-col sm:flex-row">
            <Button
              onClick={() => { setSearchError(""); setSearchResults([]); setShowSearch(true) }}
              className="bf-action-primary group h-14 rounded-none bg-[#762326] px-6 text-sm text-white hover:bg-[#5d1b1e] sm:min-w-[190px]"
            >
              <MapPin className="mr-2 size-4" />Find blood <ArrowRight className="ml-auto size-4 transition-transform group-hover:translate-x-1" />
            </Button>
            <Button onClick={() => setBloodRequestOpen(true)} variant="ghost" className="bf-action-link h-14 rounded-none px-5 text-sm">
              Request blood <ArrowUpRight className="ml-1 size-4" />
            </Button>
            <Button onClick={() => setOpenRequestsOpen(true)} variant="ghost" className="bf-action-link h-14 rounded-none px-5 text-sm">
              Browse requests <ArrowUpRight className="ml-1 size-4" />
            </Button>
            <Button onClick={openDonorSignup} variant="ghost" className="bf-action-link h-14 rounded-none px-5 text-sm">
              Become a donor <Heart className="ml-1 size-4 text-[#762326]" />
            </Button>
          </nav>

          <div className="bf-hero-meta mt-9 flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-3 text-xs text-[#716c66] sm:text-sm">
              <ShieldCheck size={17} className="shrink-0 text-[#258466]" />
              Contact details stay private until a donor offer is accepted.
            </div>
            <div className="bf-figure-label" aria-hidden="true"><span>FIG. 01</span><span>The human current</span></div>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="border-y border-black/[0.06] bg-white/70"
      >
        <div className="bf-process mx-auto grid max-w-[1440px] gap-8 px-5 py-9 sm:px-8 md:grid-cols-3 lg:px-14">
          <Feature
            icon={<MapPin size={18} />}
            title="Close to home"
            text="Search by blood type and location."
          />
          <Feature
            icon={<Heart size={18} />}
            title="People first"
            text="Connect directly when a donor is ready."
          />
          <Feature
            icon={<ShieldCheck size={18} />}
            title="Built on trust"
            text="Your information is shared with care."
          />
        </div>
      </section>

      <section
        id="community"
        className="bf-community mx-auto flex max-w-[1440px] flex-col gap-4 px-5 py-16 sm:px-8 sm:py-20 md:flex-row md:items-end md:justify-between lg:px-14"
      >
        <div>
          <p className="bf-eyebrow text-xs font-semibold uppercase tracking-[0.2em] text-[#762326]">
            The human current
          </p>
          <h2 className="mt-3 max-w-[760px] text-3xl font-semibold leading-[1.02] tracking-[-0.07em] sm:text-5xl lg:text-6xl">
            One person can change someone’s whole day.
          </h2>
        </div>
        <a
          href="#about"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#716c66] transition hover:text-[#f04438]"
        >
          See how BloodFlow works <ArrowDownRight size={16} />
        </a>
      </section>

      <section id="about" className="bf-choices relative z-10 mx-auto max-w-[1440px] px-5 pb-24 sm:px-8 lg:px-14">
        <div className="flow-choices grid gap-4 md:grid-cols-3">
          <button type="button" onClick={() => { setSearchError(""); setSearchResults([]); setShowSearch(true) }} className="flow-choice group text-left">
            <span className="flow-choice-number">01 / FIND</span>
            <MapPin className="flow-choice-icon" />
            <span className="flow-choice-title">Find a match nearby</span>
            <span className="flow-choice-copy">Search donor profiles by blood type and location.</span>
            <ArrowUpRight className="flow-choice-arrow" />
          </button>
          <button type="button" onClick={() => setOpenRequestsOpen(true)} className="flow-choice group text-left">
            <span className="flow-choice-number">02 / OFFER</span>
            <Heart className="flow-choice-icon" />
            <span className="flow-choice-title">Show up for someone</span>
            <span className="flow-choice-copy">Browse open requests and offer to donate.</span>
            <ArrowUpRight className="flow-choice-arrow" />
          </button>
          <button type="button" onClick={() => setBloodRequestOpen(true)} className="flow-choice group text-left">
            <span className="flow-choice-number">03 / ASK</span>
            <Droplet className="flow-choice-icon" />
            <span className="flow-choice-title">Create a blood request</span>
            <span className="flow-choice-copy">Share what is needed so nearby donors can respond.</span>
            <ArrowUpRight className="flow-choice-arrow" />
          </button>
        </div>
        <footer className="flow-footer mt-10 flex flex-col gap-4 border-t border-black/10 pt-6 text-sm text-[#716c66] sm:flex-row sm:items-center sm:justify-between">
          <span className="font-semibold tracking-tight text-[#171717]">bloodflow<span className="text-[#f04438]">.</span></span>
          <span>Made for the moments when people need each other.</span>
          <span className="inline-flex items-center gap-2"><ShieldCheck size={15} className="text-[#258466]" />Contact shared after acceptance</span>
        </footer>
      </section>

      {showSearch && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/35 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowSearch(false)
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setShowSearch(false)
          }}
        >
          <Card
            role="dialog"
            aria-modal="true"
            aria-labelledby="donor-search-title"
            className="my-auto w-full max-w-md rounded-3xl border-0 shadow-2xl"
          >
            <CardHeader>
              <div className="mb-2 flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-2xl bg-[#fff1ef] text-[#f04438]">
                  <MapPin size={20} />
                </span>
                <button
                  type="button"
                  onClick={() => setShowSearch(false)}
                  className="rounded-full p-2 text-[#827c76] hover:bg-black/5"
                  aria-label="Close donor search"
                >
                  <X size={18} />
                </button>
              </div>
              <CardTitle
                id="donor-search-title"
                className="text-2xl tracking-[-0.05em]"
              >
                Find blood nearby
              </CardTitle>
              <CardDescription>
                Choose your city to start looking for compatible donors.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={submitSearch} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="blood-type">Blood type needed</Label>
                  <select
                    id="blood-type"
                    value={bloodType}
                    onChange={(event) =>
                      setBloodType(event.target.value as BloodType)
                    }
                    className="h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="O_NEGATIVE">O−</option>
                    <option value="O_POSITIVE">O+</option>
                    <option value="A_NEGATIVE">A−</option>
                    <option value="A_POSITIVE">A+</option>
                    <option value="B_NEGATIVE">B−</option>
                    <option value="B_POSITIVE">B+</option>
                    <option value="AB_NEGATIVE">AB−</option>
                    <option value="AB_POSITIVE">AB+</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    placeholder="e.g. Pune"
                    className="h-12 rounded-xl"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={state}
                    onChange={(event) => setState(event.target.value)}
                    placeholder="e.g. Maharashtra"
                    className="h-12 rounded-xl"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  disabled={searchLoading}
                  className="h-12 w-full rounded-xl bg-[#f04438] text-white hover:bg-[#d9362b]"
                >
                  {searchLoading ? (
                    <>
                      <LoaderCircle className="mr-2 size-4 animate-spin" />
                      Searching…
                    </>
                  ) : (
                    <>
                      Search donors <ArrowRight className="ml-2 size-4" />
                    </>
                  )}
                </Button>
              </form>

              {searchError && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl bg-[#fff1ef] px-3 py-2 text-sm text-[#b93229]"
                >
                  {searchError}
                </p>
              )}

              {searchResults.length > 0 && (
  <div className="mt-5 space-y-3">
    <p className="text-sm font-medium">
      {searchResults.length} compatible donor
      {searchResults.length === 1 ? "" : "s"}
    </p>

    {searchResults.map((donor) => (
      <div
        key={donor.id}
        className="flex items-center justify-between rounded-2xl border border-black/5 bg-[#faf8f5] p-4"
      >
        <div>
          <p className="font-semibold">
            {donor.bloodType
              .replace("_", " ")
              .replace("POSITIVE", "+")
              .replace("NEGATIVE", "−")}
          </p>
          <p className="mt-1 text-sm text-[#827c76]">
            {donor.city}, {donor.state}
          </p>
        </div>
        <span className="rounded-full bg-[#e8f5ee] px-3 py-1 text-xs font-medium text-[#258466]">
          Available
        </span>
      </div>
    ))}

    {donorPageNumber + 1 < donorTotalPages && (
      <Button
        type="button"
        variant="outline"
        disabled={searchLoading}
        onClick={() => void loadMoreDonors()}
        className="w-full rounded-xl"
      >
        {searchLoading ? "Loading…" : "Load more donors"}
      </Button>
    )}
  </div>
)}
              {donorPageNumber + 1 < donorTotalPages && (
  <Button
    type="button"
    variant="outline"
    disabled={searchLoading}
    onClick={() => void loadMoreDonors()}
    className="w-full rounded-xl"
  >
    {searchLoading ? "Loading…" : "Load more donors"}
  </Button>
)}
              {!searchLoading &&
                searchResults.length === 0 &&
                !searchError && (
                  <p className="mt-4 text-center text-sm text-[#827c76]">
                    Search for compatible donors in this area.
                  </p>
                )}
            </CardContent>
          </Card>
        </div>
      )}

      <DonorSignupDialog
        open={donorSignupOpen}
        onClose={() => setDonorSignupOpen(false)}
        onSuccess={setUserName}
      />

      <LoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={setUserName}
      />
      <BloodRequestDialog
  open={bloodRequestOpen}
  onClose={() => setBloodRequestOpen(false)}
/>
<MyRequestsDialog
  open={myRequestsOpen}
  onClose={() => setMyRequestsOpen(false)}
/>
<OpenRequestsDialog
  open={openRequestsOpen}
  onClose={() => setOpenRequestsOpen(false)}
/>
<MyOffersDialog
  open={myOffersOpen}
  onClose={() => setMyOffersOpen(false)}
/>
<ProfileDialog
  open={profileOpen}
  onClose={() => setProfileOpen(false)}
  onLogout={() => setUserName("")}
/>
    </main>
  )
}

function Feature({
  icon,
  title,
  text,
}: {
  icon: ReactNode
  title: string
  text: string
}) {
  return (
    <article className="flex items-start gap-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff1ef] text-[#f04438]">
        {icon}
      </span>
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-[#827c76]">{text}</p>
      </div>
      <Plus size={14} className="ml-auto mt-1 text-[#c9c2bb]" />
    </article>
  )

}

export default App
