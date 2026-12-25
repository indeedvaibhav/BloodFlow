import { useCallback, useEffect, useRef, useState } from "react"
import { Volume2, VolumeX } from "lucide-react"
import "./landing-intro.css"

// In-memory flag resets on every full browser refresh (Ctrl+R, F5, hard refresh)
// so the intro plays on every refresh, while preventing unwanted auto-replay
// during SPA navigation inside the same tab session.
let hasPlayedIntroThisPageLoad = false

// Safety timeout only for stalled/failed video loading so users cannot get trapped.
const STALL_FALLBACK_MS = 12000
const FINAL_FRAME_HOLD_MS = 180
const FADE_DURATION_MS = 950

type LandingIntroProps = {
  forcePlay?: boolean
  onComplete?: () => void
}

function shouldAutoPlayIntro() {
  if (typeof window === "undefined") return false
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false
  return !hasPlayedIntroThisPageLoad
}

export function LandingIntro({ forcePlay = false, onComplete }: LandingIntroProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [mounted, setMounted] = useState(() => forcePlay || shouldAutoPlayIntro())
  const [fading, setFading] = useState(false)
  const [muted, setMuted] = useState(true)
  const fadingRef = useRef(false)
  const completedRef = useRef(false)
  const endHoldTimerRef = useRef<number | null>(null)
  const stallTimerRef = useRef<number | null>(null)

  const clearTimers = useCallback(() => {
    if (endHoldTimerRef.current !== null) {
      window.clearTimeout(endHoldTimerRef.current)
      endHoldTimerRef.current = null
    }
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current)
      stallTimerRef.current = null
    }
  }, [])

  const finish = useCallback(() => {
    if (completedRef.current) return
    completedRef.current = true
    clearTimers()
    hasPlayedIntroThisPageLoad = true
    setMounted(false)
    onComplete?.()
  }, [clearTimers, onComplete])

  const beginFade = useCallback(() => {
    if (fadingRef.current) return
    fadingRef.current = true
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current)
      stallTimerRef.current = null
    }
    setFading(true)
  }, [])

  const handleVideoEnded = useCallback(() => {
    if (fadingRef.current || endHoldTimerRef.current !== null) return
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current)
      stallTimerRef.current = null
    }
    // Brief hold on the actual final frame before starting the smooth fade-out.
    endHoldTimerRef.current = window.setTimeout(() => {
      endHoldTimerRef.current = null
      beginFade()
    }, FINAL_FRAME_HOLD_MS)
  }, [beginFade])

  const resetStallTimer = useCallback(() => {
    if (fadingRef.current || completedRef.current) return
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current)
    }
    stallTimerRef.current = window.setTimeout(beginFade, STALL_FALLBACK_MS)
  }, [beginFade])

  // Handle reduced motion when forcePlay is triggered directly
  useEffect(() => {
    if (forcePlay && typeof window !== "undefined") {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        finish()
        return
      }
      clearTimers()
      fadingRef.current = false
      completedRef.current = false
      setFading(false)
      setMounted(true)
    }
  }, [forcePlay, finish, clearTimers])

  // Start original video from 0s whenever the intro mounts
  useEffect(() => {
    if (!mounted) return
    const video = videoRef.current
    if (!video) return
    video.currentTime = 0
    video.muted = true
    resetStallTimer()
    void video.play().catch(() => {
      // Autoplay blocked: let stall fallback or Skip Intro reveal the landing page
    })

    return clearTimers
  }, [mounted, resetStallTimer, clearTimers])

  // Lock body scroll only while mounted & not fading; bind Escape key
  useEffect(() => {
    if (!mounted) return

    const previousOverflow = document.body.style.overflow
    if (!fading) {
      document.body.style.overflow = "hidden"
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") beginFade()
    }
    window.addEventListener("keydown", onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [beginFade, fading, mounted])

  // Guarantee complete unmount after CSS transition even if transitionend doesn't fire
  useEffect(() => {
    if (!mounted || !fading) return
    const timer = window.setTimeout(finish, FADE_DURATION_MS + 150)
    return () => window.clearTimeout(timer)
  }, [fading, finish, mounted])

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted
  }, [muted])

  if (!mounted) return null

  return (
    <section
      className={`landing-intro${fading ? " landing-intro--fading" : ""}`}
      aria-label="BloodFlow introduction"
      onTransitionEnd={(event) => {
        if (fading && event.target === event.currentTarget) finish()
      }}
    >
      <video
        ref={videoRef}
        className="landing-intro__video"
        src="/bloodflow-intro.mp4"
        autoPlay
        muted={muted}
        playsInline
        preload="auto"
        onPlaying={resetStallTimer}
        onTimeUpdate={resetStallTimer}
        onWaiting={resetStallTimer}
        onStalled={resetStallTimer}
        onEnded={handleVideoEnded}
        onError={beginFade}
      />

      <div className="landing-intro__brand" aria-label="Bloodflow">
        <span className="landing-intro__mark" aria-hidden="true">
          <svg viewBox="0 0 36 36" fill="none">
            <path
              d="M8 29V7.5c7.8-1.5 13 .9 13 6.4 0 4.2-3.7 6.4-10.4 6.4"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M13 20.1c9.4-1.6 15.3.7 15.3 6.2 0 4-3.7 6.1-8.5 6.1-4.7 0-8.1-2.5-9.2-5.9"
              stroke="#F04438"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M22.5 23.4c1.9 2.5 2.9 3.9 2.9 5a2.9 2.9 0 1 1-5.8 0c0-1.1 1-2.5 2.9-5Z" fill="#F04438" />
          </svg>
        </span>
        <span className="landing-intro__wordmark">Bloodflow</span>
      </div>

      <div className="landing-intro__controls">
        <button
          type="button"
          className="landing-intro__control"
          onClick={() => setMuted((value) => !value)}
          aria-label={muted ? "Turn intro sound on" : "Mute intro sound"}
          title={muted ? "Turn sound on" : "Mute sound"}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button type="button" className="landing-intro__skip" onClick={beginFade}>
          Skip intro <span aria-hidden="true">↗</span>
        </button>
      </div>
    </section>
  )
}
