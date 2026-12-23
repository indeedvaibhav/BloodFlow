import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Droplets,
  Eye,
  EyeOff,
  HeartHandshake,
  Lock,
} from "lucide-react"
import { useAuth, type WorkspaceMode } from "../../app/auth-context"
import { BloodFlowLogo } from "../../components/bloodflow-logo"
import { ApiError } from "../../lib/api/client"
import {
  createDonorProfile,
  loginUser,
  registerUser,
  requestPasswordReset,
  resetPassword,
  updateDonorProfile,
} from "../../lib/api/endpoints"
import type { BloodType } from "../../lib/api/types"
import { BLOOD_TYPES, formatBloodType } from "../../lib/blood"

type AuthTab = "login" | "signup"
type AuthView = "default" | "forgot" | "reset"
type SignupStep = "role" | "details" | "donor-profile" | "donor-review" | "success"

export function AuthPage() {
  const { applyAuthenticatedSession, sessionExpired, clearSessionExpired } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const nextPath = searchParams.get("next")
  const initialRole = searchParams.get("role")
  const modeParam = searchParams.get("mode")
  const tokenParam = searchParams.get("token") ?? ""
  const initialTab: AuthTab =
    modeParam === "signup" || initialRole === "donor"
      ? "signup"
      : "login"

  const [view, setView] = useState<AuthView>(
    modeParam === "reset" ? "reset" : modeParam === "forgot" ? "forgot" : "default",
  )
  const [tab, setTab] = useState<AuthTab>(initialTab)
  const [step, setStep] = useState<SignupStep>(
    initialRole === "donor" || initialRole === "requester" ? "details" : "role",
  )
  const [role, setRole] = useState<WorkspaceMode>(
    initialRole === "donor" ? "donor" : "requester",
  )

  // Login fields
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [showLoginPassword, setShowLoginPassword] = useState(false)

  // Password reset fields
  const [forgotEmail, setForgotEmail] = useState("")
  const [forgotMessage, setForgotMessage] = useState<string | null>(null)
  const [resetToken, setResetToken] = useState(tokenParam)
  const [resetNewPassword, setResetNewPassword] = useState("")
  const [resetConfirmPassword, setResetConfirmPassword] = useState("")
  const [resetSuccess, setResetSuccess] = useState<string | null>(null)

  // Signup account fields
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showSignupPassword, setShowSignupPassword] = useState(false)

  // Donor profile fields
  const [bloodType, setBloodType] = useState<BloodType>("O_POSITIVE")
  const [city, setCity] = useState("")
  const [stateCode, setStateCode] = useState("")
  const [available, setAvailable] = useState(true)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [donorWarning, setDonorWarning] = useState<string | null>(null)

  const switchTab = (next: AuthTab) => {
    setView("default")
    setTab(next)
    setError(null)
    setForgotMessage(null)
    setResetSuccess(null)
    if (next === "signup" && step === "success") {
      setStep("role")
    }
  }

  const handleForgotSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setForgotMessage(null)

    if (!forgotEmail.trim() || !forgotEmail.includes("@")) {
      setError("Enter a valid email address.")
      return
    }

    setSubmitting(true)
    try {
      const response = await requestPasswordReset(forgotEmail)
      setForgotMessage(response.message)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to process your password reset request right now.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleResetSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setResetSuccess(null)

    if (!resetToken.trim()) {
      setError("Enter the reset token from your reset link.")
      return
    }
    if (resetNewPassword.length < 12) {
      setError("New password must be at least 12 characters.")
      return
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setSubmitting(true)
    try {
      const response = await resetPassword(resetToken, resetNewPassword)
      setResetSuccess(response.message)
      setResetNewPassword("")
      setResetConfirmPassword("")
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to reset your password right now.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    clearSessionExpired()

    if (!loginEmail.trim() || !loginPassword) {
      setError("Enter both your email address and password.")
      return
    }

    setSubmitting(true)
    try {
      const response = await loginUser(loginEmail, loginPassword)
      await applyAuthenticatedSession(
        {
          id: response.id,
          name: response.name,
          email: response.email,
          phone: response.phone,
          createdAt: response.createdAt,
        },
        initialRole === "donor" || initialRole === "requester"
          ? initialRole
          : undefined,
      )

      if (nextPath && nextPath.startsWith("/app")) {
        navigate(nextPath, { replace: true })
      } else {
        navigate(initialRole === "donor" ? "/app/donor" : "/app/requester", {
          replace: true,
        })
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError("Invalid email or password. Please check your credentials and try again.")
        } else {
          setError(err.message)
        }
      } else {
        setError("Unable to log in right now. Please try again.")
      }
    } finally {
      setSubmitting(false)
    }
  }

  const validateAccountDetails = (): string | null => {
    if (!fullName.trim()) return "Full name is required."
    if (fullName.trim().length > 100) return "Full name must be 100 characters or fewer."
    if (!email.trim() || !email.includes("@")) return "Enter a valid email address."
    if (password.length < 12) return "Password must be at least 12 characters."
    if (password !== confirmPassword) return "Passwords do not match."
    if (phone.trim().length > 30) return "Phone number must be 30 characters or fewer."
    return null
  }

  const handleAccountDetailsNext = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    const validationError = validateAccountDetails()
    if (validationError) {
      setError(validationError)
      return
    }

    if (role === "donor") {
      setStep("donor-profile")
      return
    }

    await performRegistration()
  }

  const handleDonorProfileNext = (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    if (!city.trim()) {
      setError("City is required.")
      return
    }
    if (!stateCode.trim()) {
      setError("State is required.")
      return
    }
    setStep("donor-review")
  }

  const performRegistration = async () => {
    setError(null)
    setDonorWarning(null)
    setSubmitting(true)

    try {
      await registerUser({
        name: fullName,
        email,
        password,
        phone: phone.trim() || null,
      })

      const loginResult = await loginUser(email, password)

      if (role === "donor") {
        try {
          await createDonorProfile({
            bloodType,
            city,
            state: stateCode,
          })
          if (!available) {
            await updateDonorProfile({
              bloodType,
              city,
              state: stateCode,
              available: false,
            })
          }
        } catch (profileErr) {
          setDonorWarning(
            profileErr instanceof Error
              ? `Your account was created, but your donor profile could not be saved yet (${profileErr.message}). You can finish it in Profile & settings.`
              : "Your account was created, but your donor profile could not be saved yet. You can finish it in Profile & settings.",
          )
        }
      }

      await applyAuthenticatedSession(
        {
          id: loginResult.id,
          name: loginResult.name,
          email: loginResult.email,
          phone: loginResult.phone,
          createdAt: loginResult.createdAt,
        },
        role,
      )
      setStep("success")
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(
          "An account with this email is already registered. Switch to Log in to access it.",
        )
        if (role === "donor") setStep("details")
      } else if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError("Unable to create your account right now. Please try again.")
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#10090B] text-[#F7EEE6] flex flex-col">
      {/* Top minimal bar */}
      <header className="border-b border-[#44292F]/60">
        <div className="mx-auto flex h-18 max-w-[1200px] items-center justify-between px-5 sm:px-8">
          <Link to="/" className="rounded-sm">
            <BloodFlowLogo tone="light" size="md" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#C9B4AC] transition-colors hover:text-[#F7EEE6]"
          >
            <ArrowLeft size={15} />
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      {/* Centered auth card */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-[460px] rounded-2xl bg-white p-7 text-[#22191C] shadow-[0_24px_70px_rgba(0,0,0,0.45)] sm:p-8">
          {step !== "success" && view === "default" && (
            <>
              <div className="text-center">
                <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#22191C]">
                  Welcome to BloodFlow
                </h1>
                <p className="mt-1.5 text-[14px] text-[#594140]">
                  Private, voluntary blood donor coordination.
                </p>
              </div>

              {/* Log in / Sign up tabs */}
              <div
                className="mt-6 grid grid-cols-2 rounded-xl border border-[#EAD2D1] bg-[#FFF0F2] p-1"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "login"}
                  onClick={() => switchTab("login")}
                  className={`h-9 rounded-lg text-[14px] font-semibold transition-all ${
                    tab === "login"
                      ? "bg-white text-[#22191C] shadow-xs"
                      : "text-[#594140] hover:text-[#22191C]"
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "signup"}
                  onClick={() => switchTab("signup")}
                  className={`h-9 rounded-lg text-[14px] font-semibold transition-all ${
                    tab === "signup"
                      ? "bg-white text-[#22191C] shadow-xs"
                      : "text-[#594140] hover:text-[#22191C]"
                  }`}
                >
                  Sign up
                </button>
              </div>
            </>
          )}

          {/* Session expired notice */}
          {sessionExpired && view === "default" && tab === "login" && step !== "success" && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F4CAA0] bg-[#FFEED9] px-3.5 py-2.5 text-[13px] text-[#8A4B00]"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>Your previous session expired. Log in again to continue.</span>
            </div>
          )}

          {/* Error alert */}
          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F2B8B3] bg-[#FFDAD6] px-3.5 py-2.5 text-[13px] text-[#93000A]"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* FORGOT PASSWORD FORM */}
          {view === "forgot" && (
            <form onSubmit={handleForgotSubmit} className="space-y-4" noValidate>
              <div className="text-center">
                <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#22191C]">
                  Reset your password
                </h1>
                <p className="mt-1.5 text-[14px] text-[#594140]">
                  Enter your account email to request a single-use reset token.
                </p>
              </div>

              {forgotMessage && (
                <div
                  role="status"
                  className="rounded-xl border border-[#9CD9C1] bg-[#D9F5E9] px-3.5 py-2.5 text-[13px] text-[#004431]"
                >
                  {forgotMessage}
                </div>
              )}

              <div>
                <label htmlFor="forgot-email" className="mb-1.5 block text-[13px] font-medium">
                  Email
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  className="bf-input"
                  placeholder="you@example.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                />
              </div>

              <p className="text-[12px] leading-relaxed text-[#7E6665]">
                Note: Outbound email delivery requires SMTP configuration on the
                server. Until configured, no email is actually sent.
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="bf-btn-primary w-full"
              >
                {submitting ? "Requesting…" : "Request password reset"}
              </button>

              <div className="flex items-center justify-between text-[13px] text-[#594140]">
                <button
                  type="button"
                  onClick={() => switchTab("login")}
                  className="font-semibold text-[#A61F2A] hover:underline"
                >
                  Back to Log in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null)
                    setView("reset")
                  }}
                  className="font-medium hover:text-[#22191C] hover:underline"
                >
                  Have a reset token?
                </button>
              </div>
            </form>
          )}

          {/* RESET PASSWORD FORM */}
          {view === "reset" && (
            <form onSubmit={handleResetSubmit} className="space-y-4" noValidate>
              <div className="text-center">
                <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#22191C]">
                  Set a new password
                </h1>
                <p className="mt-1.5 text-[14px] text-[#594140]">
                  Enter your reset token and choose a password of at least 12 characters.
                </p>
              </div>

              {resetSuccess && (
                <div
                  role="status"
                  className="rounded-xl border border-[#9CD9C1] bg-[#D9F5E9] px-3.5 py-2.5 text-[13px] text-[#004431]"
                >
                  {resetSuccess}
                </div>
              )}

              <div>
                <label htmlFor="reset-token" className="mb-1.5 block text-[13px] font-medium">
                  Reset token
                </label>
                <input
                  id="reset-token"
                  type="text"
                  className="bf-input"
                  placeholder="Paste your reset token"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="reset-new-password" className="mb-1.5 block text-[13px] font-medium">
                  New password
                </label>
                <input
                  id="reset-new-password"
                  type="password"
                  autoComplete="new-password"
                  className="bf-input"
                  placeholder="At least 12 characters"
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="reset-confirm-password" className="mb-1.5 block text-[13px] font-medium">
                  Confirm new password
                </label>
                <input
                  id="reset-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  className="bf-input"
                  placeholder="Re-enter new password"
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="bf-btn-primary w-full"
              >
                {submitting ? "Updating password…" : "Update password"}
              </button>

              <p className="text-center text-[13px] text-[#594140]">
                <button
                  type="button"
                  onClick={() => switchTab("login")}
                  className="font-semibold text-[#A61F2A] hover:underline"
                >
                  Back to Log in
                </button>
              </p>
            </form>
          )}

          {/* LOGIN FORM */}
          {view === "default" && tab === "login" && step !== "success" && (
            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-[13px] font-medium text-[#22191C]"
                >
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  className="bf-input"
                  placeholder="you@example.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="text-[13px] font-medium text-[#22191C]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null)
                      setForgotMessage(null)
                      setForgotEmail(loginEmail)
                      setView("forgot")
                    }}
                    className="text-[12px] font-semibold text-[#A61F2A] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showLoginPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="bf-input pr-11"
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((v) => !v)}
                    aria-label={showLoginPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#594140] hover:text-[#22191C]"
                  >
                    {showLoginPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="bf-btn-primary w-full"
              >
                {submitting ? "Logging in…" : "Log in"}
              </button>

              <p className="text-center text-[13px] text-[#594140]">
                New to BloodFlow?{" "}
                <button
                  type="button"
                  onClick={() => switchTab("signup")}
                  className="font-semibold text-[#A61F2A] hover:underline"
                >
                  Switch to sign up
                </button>
              </p>
            </form>
          )}

          {/* SIGN UP — STEP 1: ROLE */}
          {view === "default" && tab === "signup" && step === "role" && (
            <div className="mt-5 space-y-4">
              <p className="text-[13px] font-medium text-[#594140]">
                How would you like to start? You can use both capabilities from
                one account.
              </p>

              <div className="space-y-3" role="radiogroup" aria-label="Choose how to start">
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === "requester"}
                  onClick={() => setRole("requester")}
                  className={`flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${
                    role === "requester"
                      ? "border-[#A61F2A] bg-[#FFF0F2]"
                      : "border-[#EAD2D1] bg-white hover:bg-[#FFF8F8]"
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFDAD8] text-[#A61F2A]">
                    <Droplets size={18} />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-[#22191C]">
                      Requester
                    </span>
                    <span className="mt-0.5 block text-[13px] text-[#594140]">
                      I need blood — post requests, search donors, and review offers.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={role === "donor"}
                  onClick={() => setRole("donor")}
                  className={`flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${
                    role === "donor"
                      ? "border-[#A61F2A] bg-[#FFF0F2]"
                      : "border-[#EAD2D1] bg-white hover:bg-[#FFF8F8]"
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#D9F5E9] text-[#005C43]">
                    <HeartHandshake size={18} />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-[#22191C]">
                      Donor
                    </span>
                    <span className="mt-0.5 block text-[13px] text-[#594140]">
                      I want to donate — share availability and respond to requests.
                    </span>
                  </span>
                </button>
              </div>

              <button
                type="button"
                className="bf-btn-primary w-full"
                onClick={() => {
                  setError(null)
                  setStep("details")
                }}
              >
                <span>Continue</span>
                <ArrowRight size={15} />
              </button>
            </div>
          )}

          {/* SIGN UP — STEP 2: ACCOUNT DETAILS */}
          {view === "default" && tab === "signup" && step === "details" && (
            <form onSubmit={handleAccountDetailsNext} className="mt-5 space-y-3.5" noValidate>
              <div className="flex items-center justify-between text-[12px] font-medium text-[#594140]">
                <span>
                  {role === "donor" ? "Donor signup · Step 1 of 3" : "Requester signup"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setError(null)
                    setStep("role")
                  }}
                  className="font-semibold text-[#A61F2A] hover:underline"
                >
                  Change role
                </button>
              </div>

              <div>
                <label htmlFor="signup-name" className="mb-1 block text-[13px] font-medium">
                  Full name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  className="bf-input"
                  placeholder="Your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="mb-1 block text-[13px] font-medium">
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  className="bf-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="signup-phone" className="mb-1 block text-[13px] font-medium">
                  Phone <span className="font-normal text-[#7E6665]">(optional)</span>
                </label>
                <input
                  id="signup-phone"
                  type="tel"
                  autoComplete="tel"
                  className="bf-input"
                  placeholder="Shared only after offer acceptance"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="signup-password" className="mb-1 block text-[13px] font-medium">
                  Password <span className="font-normal text-[#7E6665]">(min. 12 characters)</span>
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showSignupPassword ? "text" : "password"}
                    autoComplete="new-password"
                    className="bf-input pr-11"
                    placeholder="At least 12 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword((v) => !v)}
                    aria-label={showSignupPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#594140] hover:text-[#22191C]"
                  >
                    {showSignupPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="signup-confirm" className="mb-1 block text-[13px] font-medium">
                  Confirm password
                </label>
                <input
                  id="signup-confirm"
                  type={showSignupPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className="bf-input"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-[#EAD2D1] bg-[#FFF8F8] px-3 py-2.5 text-[12px] leading-relaxed text-[#594140]">
                <Lock size={14} className="mt-0.5 shrink-0 text-[#005C43]" />
                <span>
                  Your name and phone stay private until a donation offer is
                  accepted.
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="bf-btn-primary w-full"
              >
                {role === "donor"
                  ? "Continue to donor profile"
                  : submitting
                    ? "Creating account…"
                    : "Create requester account"}
              </button>
            </form>
          )}

          {/* SIGN UP — STEP 3: DONOR PROFILE */}
          {view === "default" && tab === "signup" && step === "donor-profile" && (
            <form onSubmit={handleDonorProfileNext} className="mt-5 space-y-4" noValidate>
              <div className="text-[12px] font-medium text-[#594140]">
                Donor signup · Step 2 of 3
              </div>

              <div>
                <label htmlFor="donor-blood-type" className="mb-1 block text-[13px] font-medium">
                  Blood group
                </label>
                <select
                  id="donor-blood-type"
                  className="bf-input"
                  value={bloodType}
                  onChange={(e) => setBloodType(e.target.value as BloodType)}
                >
                  {BLOOD_TYPES.map((bt) => (
                    <option key={bt.value} value={bt.value}>
                      {bt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="donor-city" className="mb-1 block text-[13px] font-medium">
                    City
                  </label>
                  <input
                    id="donor-city"
                    type="text"
                    className="bf-input"
                    placeholder="e.g. Pune"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="donor-state" className="mb-1 block text-[13px] font-medium">
                    State
                  </label>
                  <input
                    id="donor-state"
                    type="text"
                    className="bf-input"
                    placeholder="e.g. Maharashtra"
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="donor-availability" className="mb-1 block text-[13px] font-medium">
                  Availability
                </label>
                <select
                  id="donor-availability"
                  className="bf-input"
                  value={available ? "available" : "unavailable"}
                  onChange={(e) => setAvailable(e.target.value === "available")}
                >
                  <option value="available">Available to donate</option>
                  <option value="unavailable">Paused for now</option>
                </select>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  className="bf-btn-secondary flex-1"
                  onClick={() => setStep("details")}
                >
                  Back
                </button>
                <button type="submit" className="bf-btn-primary flex-1">
                  Review details
                </button>
              </div>
            </form>
          )}

          {/* SIGN UP — STEP 4: DONOR REVIEW */}
          {view === "default" && tab === "signup" && step === "donor-review" && (
            <div className="mt-5 space-y-4">
              <div className="text-[12px] font-medium text-[#594140]">
                Donor signup · Step 3 of 3
              </div>

              <div className="rounded-xl border border-[#EAD2D1] bg-[#FFF8F8] p-4 text-[14px] space-y-2">
                <div className="flex justify-between gap-4">
                  <span className="text-[#594140]">Name</span>
                  <span className="font-semibold text-[#22191C]">{fullName}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#594140]">Email</span>
                  <span className="font-medium text-[#22191C] truncate">{email}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#594140]">Blood group</span>
                  <span className="font-semibold text-[#A61F2A]">
                    {formatBloodType(bloodType)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#594140]">Location</span>
                  <span className="font-medium text-[#22191C]">
                    {city}, {stateCode}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#594140]">Availability</span>
                  <span className="font-medium text-[#22191C]">
                    {available ? "Available" : "Paused"}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  className="bf-btn-secondary flex-1"
                  disabled={submitting}
                  onClick={() => setStep("donor-profile")}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="bf-btn-primary flex-1"
                  disabled={submitting}
                  onClick={performRegistration}
                >
                  {submitting ? "Finishing…" : "Create account"}
                </button>
              </div>
            </div>
          )}

          {/* SUCCESS SCREEN */}
          {step === "success" && (
            <div className="py-2 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#D9F5E9] text-[#005C43]">
                <CheckCircle2 size={24} />
              </div>
              <h1 className="mt-4 text-[24px] font-semibold tracking-[-0.02em] text-[#22191C]">
                {role === "donor" ? "Donor account ready" : "Account created"}
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-[#594140]">
                {role === "donor"
                  ? "You can now browse open requests and send donation offers."
                  : "You can now create a blood request or search for compatible donors."}
              </p>

              {donorWarning && (
                <div className="mt-4 rounded-xl border border-[#F4CAA0] bg-[#FFEED9] px-3.5 py-2.5 text-left text-[13px] text-[#8A4B00]">
                  {donorWarning}
                </div>
              )}

              <div className="mt-6 space-y-2.5">
                {role === "donor" ? (
                  <>
                    <button
                      type="button"
                      className="bf-btn-primary w-full"
                      onClick={() => navigate("/app/requests/browse", { replace: true })}
                    >
                      Browse requests
                    </button>
                    <button
                      type="button"
                      className="bf-btn-secondary w-full"
                      onClick={() => navigate("/app/donor", { replace: true })}
                    >
                      Go to donor overview
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="bf-btn-primary w-full"
                      onClick={() => navigate("/app/requests/new", { replace: true })}
                    >
                      Create a blood request
                    </button>
                    <button
                      type="button"
                      className="bf-btn-secondary w-full"
                      onClick={() => navigate("/app/requester", { replace: true })}
                    >
                      Go to requester overview
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
