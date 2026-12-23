import { useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ArrowRight,
  Building2,
  Droplets,
  FileText,
  HeartHandshake,
  Lock,
  PauseCircle,
  Play,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react"
import { useAuth } from "../../app/auth-context"
import { BloodFlowLogo } from "../../components/bloodflow-logo"
import { LandingIntro } from "../../components/landing-intro"
import { RbcHelixScene } from "../../components/rbc-helix-scene"

export function LandingPage() {
  const { user, workspaceMode } = useAuth()
  const navigate = useNavigate()
  const heroRef = useRef<HTMLElement>(null)
  const [replayCount, setReplayCount] = useState(0)

  const handleAction = (destination: string, preferredMode?: "requester" | "donor") => {
    if (user) {
      navigate(destination)
      return
    }
    const params = new URLSearchParams()
    params.set("next", destination)
    if (preferredMode) {
      params.set("role", preferredMode)
    }
    navigate(`/auth?${params.toString()}`)
  }

  return (
    <div className="bf-dark-focus min-h-screen bg-[#10090B] text-[#F7EEE6]">
      <LandingIntro
        key={replayCount}
        forcePlay={replayCount > 0}
        onComplete={() => {
          if (replayCount > 0) setReplayCount(0)
        }}
      />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#44292F]/60 bg-[#10090B]/95 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link to="/" className="rounded-sm">
            <BloodFlowLogo tone="light" size="md" />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 md:flex"
          >
            <a
              href="#how-it-works"
              className="text-[14px] font-medium text-[#C9B4AC] transition-colors hover:text-[#F7EEE6]"
            >
              How it works
            </a>
            <a
              href="#community"
              className="text-[14px] font-medium text-[#C9B4AC] transition-colors hover:text-[#F7EEE6]"
            >
              Community
            </a>
            <a
              href="#about"
              className="text-[14px] font-medium text-[#C9B4AC] transition-colors hover:text-[#F7EEE6]"
            >
              About
            </a>
          </nav>

          {user ? (
            <Link
              to={workspaceMode === "donor" ? "/app/donor" : "/app/requester"}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] bg-[#A61F2A] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#762326]"
            >
              <span>Open workspace</span>
              <ArrowRight size={15} />
            </Link>
          ) : (
            <Link
              to="/auth"
              className="inline-flex h-10 items-center justify-center rounded-[8px] bg-[#A61F2A] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#762326]"
            >
              Log in / Sign up
            </Link>
          )}
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section
          ref={heroRef}
          className="relative overflow-hidden border-b border-[#44292F]/50"
        >
          {/* Cinematic 3D red blood cell double-helix background (pointer-events-none) */}
          <RbcHelixScene heroRef={heroRef} />

          <div className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
            <div className="lg:col-span-7">
              <button
                type="button"
                onClick={() => setReplayCount((count) => count + 1)}
                className="inline-flex items-center gap-2 rounded-full border border-[#44292F] bg-[#240D13]/90 px-3.5 py-1.5 text-[13px] font-medium text-[#C9B4AC] transition-colors hover:border-[#762326] hover:text-[#F7EEE6]"
              >
                <Play size={13} className="text-[#E53942]" />
                <span>Watch intro film</span>
              </button>

              <h1 className="mt-6 text-[42px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#F7EEE6] sm:text-[56px] lg:text-[64px]">
                Life flows between us.
              </h1>

              <p className="mt-5 max-w-[540px] text-[17px] leading-[1.6] text-[#C9B4AC]">
                BloodFlow connects people who need blood with nearby donors. Find
                help, share a request, or offer to donate.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => handleAction("/app/donors/search", "requester")}
                  className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#A61F2A] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#762326]"
                >
                  <Search size={16} />
                  <span>Find blood</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction("/app/requests/new", "requester")}
                  className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-[#44292F] bg-[#240D13]/90 px-5 text-[14px] font-semibold text-[#F7EEE6] transition-colors hover:border-[#762326] hover:bg-[#31181F]"
                >
                  <span>Request blood</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction("/app/requests/browse", "donor")}
                  className="inline-flex h-11 items-center gap-1.5 px-2 text-[14px] font-semibold text-[#F7EEE6] transition-colors hover:text-[#E53942]"
                >
                  <span>Browse requests</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>

            {/* Privacy info card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#44292F] bg-[#240D13]/90 p-6 backdrop-blur-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-[#C9B4AC]">
                    Privacy-first matching
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00513C]/80 px-2.5 py-0.5 text-[12px] font-medium text-[#67DBB1]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#67DBB1]" />
                    Protected
                  </span>
                </div>

                <p className="mt-4 text-[14px] leading-[1.6] text-[#F7EEE6]/90">
                  Direct name and phone details stay hidden on the server until a
                  requester reviews and accepts a donor&apos;s offer.
                </p>

                <div className="mt-5 grid grid-cols-4 gap-2">
                  {["O−", "O+", "A−", "B+"].map((group) => (
                    <div
                      key={group}
                      className="flex h-10 items-center justify-center rounded-lg border border-[#44292F] bg-[#190C10] text-[13px] font-semibold text-[#C9B4AC]"
                    >
                      {group}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="border-b border-[#44292F]/50 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <h2 className="text-[32px] font-semibold tracking-[-0.02em] text-[#F7EEE6] sm:text-[42px]">
              How BloodFlow works
            </h2>
            <p className="mt-3 max-w-[560px] text-[16px] leading-[1.6] text-[#C9B4AC]">
              Designed for urgent moments when clarity matters most. Three steps
              from request to private coordination.
            </p>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                {
                  icon: FileText,
                  title: "Share a request or profile",
                  body: "Requesters post blood group, units needed, and hospital location. Voluntary donors set their blood type, city, and availability.",
                },
                {
                  icon: Send,
                  title: "Match by compatibility & location",
                  body: "Compatible donors in the same city and state discover open requests and submit a donation offer directly.",
                },
                {
                  icon: ShieldCheck,
                  title: "Accept and connect privately",
                  body: "Once a requester accepts one offer, authorized contact details are shared between both people to coordinate directly.",
                },
              ].map((step) => {
                const Icon = step.icon
                return (
                  <div
                    key={step.title}
                    className="rounded-2xl border border-[#44292F] bg-[#240D13]/75 p-6"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#44292F] bg-[#190C10] text-[#E53942]">
                      <Icon size={18} />
                    </div>
                    <h3 className="mt-5 text-[17px] font-semibold text-[#F7EEE6]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-[1.6] text-[#C9B4AC]">
                      {step.body}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Requester & Donor pathways */}
        <section
          id="community"
          className="border-b border-[#44292F]/50 py-16 sm:py-24"
        >
          <div className="mx-auto grid max-w-[1200px] gap-6 px-5 sm:px-8 md:grid-cols-2">
            <div className="flex flex-col rounded-2xl border border-[#44292F] bg-[#240D13]/75 p-8">
              <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#E53942]">
                <Droplets size={15} />
                <span>For requesters</span>
              </div>
              <h2 className="mt-4 text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#F7EEE6]">
                When someone needs blood urgently
              </h2>
              <p className="mt-3 text-[15px] leading-[1.6] text-[#C9B4AC]">
                Publish a structured request, search compatible donors in your area,
                and review incoming offers in one calm workspace.
              </p>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => handleAction("/app/requests/new", "requester")}
                  className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#A61F2A] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#762326]"
                >
                  <span>Create a blood request</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>

            <div className="flex flex-col rounded-2xl border border-[#44292F] bg-[#240D13]/75 p-8">
              <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#67DBB1]">
                <HeartHandshake size={15} />
                <span>For voluntary donors</span>
              </div>
              <h2 className="mt-4 text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#F7EEE6]">
                Give when your blood type matches
              </h2>
              <p className="mt-3 text-[15px] leading-[1.6] text-[#C9B4AC]">
                Set your blood group, city, and availability once. Browse open
                requests nearby and offer to donate when you are able.
              </p>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => handleAction("/app/requests/browse", "donor")}
                  className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-[#44292F] bg-[#190C10] px-5 text-[14px] font-semibold text-[#F7EEE6] transition-colors hover:border-[#762326] hover:bg-[#31181F]"
                >
                  <span>Register as a donor</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy and trust */}
        <section id="about" className="py-16 sm:py-24">
          <div className="mx-auto grid max-w-[1200px] items-start gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 className="text-[30px] font-semibold leading-[1.18] tracking-[-0.02em] text-[#F7EEE6] sm:text-[36px]">
                Built on privacy and human trust
              </h2>
              <p className="mt-4 text-[15px] leading-[1.65] text-[#C9B4AC]">
                Medical urgency never justifies exposing personal contact
                information publicly. On BloodFlow, phone numbers and names stay
                private until a requester explicitly accepts a donation offer.
              </p>

              <ul className="mt-6 space-y-3.5 text-[14px] text-[#F7EEE6]/90">
                <li className="flex items-start gap-3">
                  <Lock size={16} className="mt-0.5 shrink-0 text-[#67DBB1]" />
                  <span>Contact details revealed only after offer acceptance</span>
                </li>
                <li className="flex items-start gap-3">
                  <PauseCircle size={16} className="mt-0.5 shrink-0 text-[#67DBB1]" />
                  <span>Donors can pause or update availability at any time</span>
                </li>
                <li className="flex items-start gap-3">
                  <Building2 size={16} className="mt-0.5 shrink-0 text-[#67DBB1]" />
                  <span>
                    Coordination designed to complement hospital blood banks and
                    clinical screening
                  </span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[#44292F] bg-[#240D13]/75 p-6 sm:p-7">
                <h3 className="text-[16px] font-semibold text-[#F7EEE6]">
                  How privacy is enforced
                </h3>
                <p className="mt-2 text-[14px] leading-[1.6] text-[#C9B4AC]">
                  Privacy checks run on the BloodFlow backend server, not just in
                  the browser.
                </p>

                <div className="mt-6 space-y-3">
                  <div className="rounded-xl border border-[#44292F] bg-[#190C10] p-4">
                    <p className="text-[13px] font-semibold text-[#F7EEE6]">
                      One account for both roles
                    </p>
                    <p className="mt-1 text-[13px] text-[#C9B4AC]">
                      Donor profiles are separate from account identity, so a
                      requester can opt into donating later with the same account.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#44292F] bg-[#190C10] p-4">
                    <p className="text-[13px] font-semibold text-[#F7EEE6]">
                      ABO/Rh pre-filtering only
                    </p>
                    <p className="mt-1 text-[13px] text-[#C9B4AC]">
                      Blood group filtering helps organize coordination; final
                      cross-matching and medical eligibility are always determined
                      by qualified hospital clinicians.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#44292F]/60 bg-[#0B0507] py-10">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <div>
            <BloodFlowLogo tone="light" size="sm" />
            <p className="mt-2 text-[13px] text-[#C9B4AC]">
              Voluntary blood donor coordination platform. In a life-threatening
              emergency, contact local emergency services.
            </p>
          </div>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-[13px] text-[#C9B4AC]"
          >
            <a href="#how-it-works" className="hover:text-[#F7EEE6]">
              How it works
            </a>
            <a href="#community" className="hover:text-[#F7EEE6]">
              Community
            </a>
            <a href="#about" className="hover:text-[#F7EEE6]">
              Privacy &amp; trust
            </a>
            <Link to="/auth" className="hover:text-[#F7EEE6]">
              Log in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
