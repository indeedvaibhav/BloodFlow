import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { CheckCircle2, LogOut } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "../../app/auth-context"
import { ErrorBanner } from "../../components/states"
import { ApiError } from "../../lib/api/client"
import {
  createDonorProfile,
  updateCurrentUser,
  updateDonorProfile,
  updateLastDonationDate,
} from "../../lib/api/endpoints"
import type { BloodType } from "../../lib/api/types"
import { BLOOD_TYPES } from "../../lib/blood"

export function ProfileSettingsPage() {
  const {
    user,
    donorProfile,
    donorProfileLoaded,
    setDonorProfile,
    updateUser,
    logout,
  } = useAuth()
  const navigate = useNavigate()

  // Account details form
  const [fullName, setFullName] = useState(user?.name ?? "")
  const [phone, setPhone] = useState(user?.phone ?? "")
  const [savingAccount, setSavingAccount] = useState(false)
  const [accountError, setAccountError] = useState<string | null>(null)
  const [accountSaved, setAccountSaved] = useState<string | null>(null)

  // Donor profile form
  const [bloodType, setBloodType] = useState<BloodType>("O_POSITIVE")
  const [city, setCity] = useState("")
  const [stateCode, setStateCode] = useState("")
  const [available, setAvailable] = useState(true)
  const [lastDonationDate, setLastDonationDate] = useState("")

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const todayIso = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    if (user) {
      setFullName(user.name)
      setPhone(user.phone ?? "")
    }
  }, [user])

  useEffect(() => {
    if (donorProfile) {
      setBloodType(donorProfile.bloodType)
      setCity(donorProfile.city)
      setStateCode(donorProfile.state)
      setAvailable(donorProfile.available)
      setLastDonationDate(donorProfile.lastDonationDate ?? "")
    }
  }, [donorProfile])

  const handleSaveAccount = async (event: React.FormEvent) => {
    event.preventDefault()
    setAccountError(null)
    setAccountSaved(null)

    if (!fullName.trim()) {
      setAccountError("Full name is required.")
      return
    }
    if (fullName.trim().length > 100) {
      setAccountError("Full name must be 100 characters or fewer.")
      return
    }
    if (phone.trim().length > 30) {
      setAccountError("Phone number must be 30 characters or fewer.")
      return
    }

    setSavingAccount(true)
    try {
      const updated = await updateCurrentUser({
        name: fullName,
        phone: phone.trim() || null,
      })
      updateUser(updated)
      setAccountSaved("Account details updated.")
      toast.success("Account details saved.")
    } catch (err) {
      setAccountError(
        err instanceof ApiError
          ? err.message
          : "Unable to update account details right now.",
      )
    } finally {
      setSavingAccount(false)
    }
  }

  const handleSaveDonorProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setSavedNotice(null)

    if (!city.trim() || !stateCode.trim()) {
      setError("City and state are required for your donor profile.")
      return
    }
    if (city.trim().length > 60 || stateCode.trim().length > 60) {
      setError("City and state must be 60 characters or fewer.")
      return
    }
    if (lastDonationDate && lastDonationDate > todayIso) {
      setError("Last donation date cannot be in the future.")
      return
    }

    setSaving(true)
    try {
      let updated = donorProfile
      if (!donorProfile) {
        updated = await createDonorProfile({
          bloodType,
          city,
          state: stateCode,
        })
        if (!available) {
          updated = await updateDonorProfile({
            bloodType,
            city,
            state: stateCode,
            available: false,
          })
        }
      } else {
        updated = await updateDonorProfile({
          bloodType,
          city,
          state: stateCode,
          available,
        })
      }

      if (
        lastDonationDate &&
        lastDonationDate !== (donorProfile?.lastDonationDate ?? "")
      ) {
        updated = await updateLastDonationDate(lastDonationDate)
      }

      if (updated) {
        setDonorProfile(updated)
      }
      setSavedNotice("Donor profile settings saved.")
      toast.success("Donor profile saved.")
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to save donor profile right now.",
      )
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate("/", { replace: true })
  }

  return (
    <div className="mx-auto max-w-[820px] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[var(--bf-ink)] sm:text-[32px]">
            Profile &amp; settings
          </h1>
          <p className="mt-1 text-[15px] text-[var(--bf-ink-muted)]">
            Manage your account contact details and donor availability.
          </p>
        </div>

        <button type="button" className="bf-btn-secondary" onClick={handleLogout}>
          <LogOut size={15} />
          <span>Log out</span>
        </button>
      </div>

      {/* Account details (Full name & Phone editable via PUT /api/v1/identity/me) */}
      <form
        onSubmit={handleSaveAccount}
        className="bf-card p-6 space-y-4"
        noValidate
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[18px] font-semibold text-[var(--bf-ink)]">
            Account details
          </h2>
        </div>

        {accountError && <ErrorBanner message={accountError} />}

        {accountSaved && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-[var(--bf-success-border)] bg-[var(--bf-success-bg)] px-4 py-2.5 text-[14px] text-[#004431]"
          >
            <CheckCircle2 size={16} />
            <span>{accountSaved}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="acc-name" className="mb-1.5 block text-[13px] font-medium">
              Full name
            </label>
            <input
              id="acc-name"
              type="text"
              maxLength={100}
              className="bf-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="acc-email" className="mb-1.5 block text-[13px] font-medium">
              Email{" "}
              <span className="font-normal text-[var(--bf-ink-subtle)]">(read-only)</span>
            </label>
            <input
              id="acc-email"
              type="email"
              className="bf-input"
              value={user?.email ?? ""}
              disabled
            />
          </div>

          <div>
            <label htmlFor="acc-phone" className="mb-1.5 block text-[13px] font-medium">
              Phone number{" "}
              <span className="font-normal text-[var(--bf-ink-subtle)]">(optional)</span>
            </label>
            <input
              id="acc-phone"
              type="tel"
              maxLength={30}
              className="bf-input"
              placeholder="Shared only after offer acceptance"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--bf-border)] pt-4">
          <p className="text-[13px] text-[var(--bf-ink-subtle)]">
            Name, phone, and email are shared only when a donation offer is
            accepted. Email changes require verification and are read-only for now.
          </p>
          <button
            type="submit"
            disabled={savingAccount}
            className="bf-btn-primary"
          >
            {savingAccount ? "Saving…" : "Save account details"}
          </button>
        </div>
      </form>

      {/* Donor profile settings (fully editable & wired to backend) */}
      <form
        id="donor"
        onSubmit={handleSaveDonorProfile}
        className="bf-card p-6 space-y-5"
        noValidate
      >
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--bf-ink)]">
            Donor profile settings
          </h2>
          {donorProfileLoaded && !donorProfile && (
            <p className="mt-1 text-[14px] text-[var(--bf-ink-muted)]">
              You don&apos;t have a donor profile yet. Save these details to opt
              into donating without creating a second account.
            </p>
          )}
        </div>

        {error && <ErrorBanner message={error} />}

        {savedNotice && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-[var(--bf-success-border)] bg-[var(--bf-success-bg)] px-4 py-2.5 text-[14px] text-[#004431]"
          >
            <CheckCircle2 size={16} />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-blood-type" className="mb-1.5 block text-[13px] font-medium">
              Blood group
            </label>
            <select
              id="prof-blood-type"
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

          <div>
            <label htmlFor="prof-availability" className="mb-1.5 block text-[13px] font-medium">
              Availability
            </label>
            <select
              id="prof-availability"
              className="bf-input"
              value={available ? "available" : "unavailable"}
              onChange={(e) => setAvailable(e.target.value === "available")}
            >
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>

          <div>
            <label htmlFor="prof-city" className="mb-1.5 block text-[13px] font-medium">
              City
            </label>
            <input
              id="prof-city"
              type="text"
              maxLength={60}
              className="bf-input"
              placeholder="e.g. Pune"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="prof-state" className="mb-1.5 block text-[13px] font-medium">
              State
            </label>
            <input
              id="prof-state"
              type="text"
              maxLength={60}
              className="bf-input"
              placeholder="e.g. Maharashtra"
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="prof-last-donation" className="mb-1.5 block text-[13px] font-medium">
              Last donation date{" "}
              <span className="font-normal text-[var(--bf-ink-subtle)]">(optional)</span>
            </label>
            <input
              id="prof-last-donation"
              type="date"
              max={todayIso}
              className="bf-input"
              value={lastDonationDate}
              onChange={(e) => setLastDonationDate(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end border-t border-[var(--bf-border)] pt-4">
          <button type="submit" disabled={saving} className="bf-btn-primary">
            {saving
              ? "Saving…"
              : donorProfile
                ? "Save changes"
                : "Create donor profile"}
          </button>
        </div>
      </form>
    </div>
  )
}
