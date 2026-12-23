import { Component, Suspense, lazy, useEffect, useState } from "react"
import { Pause, Play } from "lucide-react"

const RbcHelixCanvas = lazy(() => import("./rbc-helix-canvas"))

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false
  try {
    const canvas = document.createElement("canvas")
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl")),
    )
  } catch {
    return false
  }
}

class SceneErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) return this.props.fallback
    return this.props.children
  }
}

function StaticFallback() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <svg
        className="h-full w-full opacity-90"
        viewBox="0 0 1280 680"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="bf-rbc-fallback-glow" cx="72%" cy="42%" r="48%">
            <stop offset="0%" stopColor="#A61F2A" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#762326" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#10090B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1280" height="680" fill="url(#bf-rbc-fallback-glow)" />
        <ellipse
          cx="930"
          cy="240"
          rx="96"
          ry="62"
          fill="#5A1419"
          fillOpacity="0.28"
          stroke="#762326"
          strokeOpacity="0.35"
        />
        <ellipse
          cx="780"
          cy="510"
          rx="54"
          ry="38"
          fill="#441016"
          fillOpacity="0.34"
          stroke="#762326"
          strokeOpacity="0.3"
        />
      </svg>
    </div>
  )
}

export function RbcHelixScene({
  heroRef,
}: {
  heroRef: React.RefObject<HTMLElement | null>
}) {
  const [webglReady] = useState<boolean>(detectWebGL)
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  )
  const [userPaused, setUserPaused] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  )
  const [tabVisible, setTabVisible] = useState<boolean>(() =>
    typeof document !== "undefined" ? !document.hidden : true,
  )
  const [heroInView, setHeroInView] = useState(true)
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  )

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const onMotionChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches)
      if (event.matches) setUserPaused(true)
    }
    mq.addEventListener("change", onMotionChange)

    const onVisibility = () => setTabVisible(!document.hidden)
    document.addEventListener("visibilitychange", onVisibility)

    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener("resize", onResize, { passive: true })

    return () => {
      mq.removeEventListener("change", onMotionChange)
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  useEffect(() => {
    const el = heroRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      (entries) => {
        setHeroInView(entries.some((entry) => entry.isIntersecting))
      },
      { threshold: 0.05 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [heroRef])

  const active = !userPaused && tabVisible && heroInView

  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        {webglReady ? (
          <SceneErrorBoundary fallback={<StaticFallback />}>
            <Suspense fallback={<StaticFallback />}>
              <RbcHelixCanvas active={active} compact={isMobile} />
            </Suspense>
          </SceneErrorBoundary>
        ) : (
          <StaticFallback />
        )}

        {/* Restrained oxblood/near-black readability vignette behind hero text */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 72% at 72% 48%, rgba(16,9,11,0.08) 0%, rgba(16,9,11,0.48) 60%, rgba(16,9,11,0.88) 100%)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(16,9,11,0.82) 0%, rgba(16,9,11,0.42) 44%, rgba(16,9,11,0.12) 100%)",
          }}
        />
      </div>

      {/* Accessible Pause / Play motion control */}
      {webglReady && (
        <button
          type="button"
          onClick={() => setUserPaused((paused) => !paused)}
          aria-pressed={userPaused}
          aria-label={
            userPaused
              ? "Play background red blood cell animation"
              : "Pause background red blood cell animation"
          }
          title={
            reducedMotion && userPaused
              ? "Reduced motion enabled — click to play"
              : userPaused
                ? "Play motion"
                : "Pause motion"
          }
          className="absolute right-5 bottom-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-[#44292F] bg-[#190C10]/85 px-3 py-1.5 text-[12px] font-medium text-[#C9B4AC] backdrop-blur-md transition-colors hover:border-[#762326] hover:text-[#F7EEE6] focus-visible:outline-2 focus-visible:outline-[#E53942] sm:right-8"
        >
          {userPaused ? <Play size={12} /> : <Pause size={12} />}
          <span>{userPaused ? "Play motion" : "Pause motion"}</span>
        </button>
      )}
    </>
  )
}
