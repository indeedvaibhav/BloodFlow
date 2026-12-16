import { useEffect, useRef, useState, type FormEvent } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { Heart, LoaderCircle, LogOut, X } from "lucide-react"

import {
  getMyDonorProfile,
  logout,
  updateDonorProfile,
  updateLastDonationDate,
  type BloodType,
} from "@/lib/api"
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

type ProfileDialogProps = {
  open: boolean
  onClose: () => void
  onLogout: () => void
}

const bloodTypes: { value: BloodType; label: string }[] = [
  { value: "O_NEGATIVE", label: "O−" },
  { value: "O_POSITIVE", label: "O+" },
  { value: "A_NEGATIVE", label: "A−" },
  { value: "A_POSITIVE", label: "A+" },
  { value: "B_NEGATIVE", label: "B−" },
  { value: "B_POSITIVE", label: "B+" },
  { value: "AB_NEGATIVE", label: "AB−" },
  { value: "AB_POSITIVE", label: "AB+" },
]

export function ProfileDialog({
  open,
  onClose,
  onLogout,
}: ProfileDialogProps) {
  const [bloodType, setBloodType] = useState<BloodType>("O_POSITIVE")
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [available, setAvailable] = useState(true)
  const [lastDonationDate, setLastDonationDate] = useState("")
  const [loading, setLoading] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingDate, setSavingDate] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    let active = true
    setLoading(true)
    setError("")
    setSuccess("")

    getMyDonorProfile()
      .then((profile) => {
        if (!active) return
        setBloodType(profile.bloodType)
        setCity(profile.city)
        setState(profile.state)
        setAvailable(profile.available)
        setLastDonationDate(profile.lastDonationDate ?? "")
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load your donor profile.",
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [open])

  useGSAP(
    () => {
      if (!open) return

      gsap.fromTo(
        ".profile-dialog-card",
        { y: 22, scale: 0.97, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.38, ease: "power3.out" },
      )
    },
    { scope: dialogRef, dependencies: [open] },
  )

  if (!open) return null

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setSuccess("")
    setSavingProfile(true)

    try {
      const profile = await updateDonorProfile({
        bloodType,
        city: city.trim(),
        state: state.trim(),
        available,
      })

      setBloodType(profile.bloodType)
      setCity(profile.city)
      setState(profile.state)
      setAvailable(profile.available)
      setSuccess("Your donor profile was updated.")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update your donor profile.",
      )
    } finally {
      setSavingProfile(false)
    }
  }

  async function saveDonationDate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setSuccess("")

    if (!lastDonationDate) {
      setError("Choose your last donation date first.")
      return
    }

    setSavingDate(true)

    try {
      const profile = await updateLastDonationDate(lastDonationDate)
      setLastDonationDate(profile.lastDonationDate ?? "")
      setSuccess("Your last donation date was updated.")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update your donation date.",
      )
    } finally {
      setSavingDate(false)
    }
  }

  function handleLogout() {
    logout()
    onLogout()
    onClose()
  }

  const busy = loading || savingProfile || savingDate

  return (
    <div
      ref={dialogRef}
      role="presentation"
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose()
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !busy) onClose()
      }}
    >
      <Card
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
        className="profile-dialog-card my-auto w-full max-w-lg rounded-[28px] border-0 shadow-2xl"
      >
        <CardHeader className="relative">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close profile settings"
            className="absolute right-5 top-5 rounded-full p-2 text-[#827c76] transition hover:bg-black/5 hover:text-black disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff1ef] text-[#f04438]">
            <Heart size={22} />
          </span>
          <CardTitle
            id="profile-dialog-title"
            className="text-2xl tracking-[-0.05em]"
          >
            Donor profile
          </CardTitle>
          <CardDescription>
            Update your donor details and availability.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#716c66]">
              <LoaderCircle className="size-4 animate-spin" />
              Loading your profile…
            </div>
          ) : (
            <div className="space-y-6">
              <form onSubmit={saveProfile} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="profile-blood-type">Blood type</Label>
                  <select
                    id="profile-blood-type"
                    value={bloodType}
                    onChange={(event) =>
                      setBloodType(event.target.value as BloodType)
                    }
                    className="h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    required
                  >
                    {bloodTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="profile-city">City</Label>
                    <Input
                      id="profile-city"
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      className="h-12 rounded-xl"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="profile-state">State</Label>
                    <Input
                      id="profile-state"
                      value={state}
                      onChange={(event) => setState(event.target.value)}
                      className="h-12 rounded-xl"
                      required
                    />
                  </div>
                </div>

                <label
                  htmlFor="profile-available"
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-black/5 bg-[#faf8f5] p-3"
                >
                  <input
                    id="profile-available"
                    type="checkbox"
                    checked={available}
                    onChange={(event) => setAvailable(event.target.checked)}
                    className="size-4 accent-[#f04438]"
                  />
                  <span>
                    <span className="block text-sm font-medium">
                      Available to donate
                    </span>
                    <span className="block text-xs text-[#827c76]">
                      Turn this off to hide your profile from donor searches.
                    </span>
                  </span>
                </label>

                <Button
                  type="submit"
                  disabled={busy}
                  className="h-12 w-full rounded-xl bg-[#f04438] text-white hover:bg-[#d9362b]"
                >
                  {savingProfile ? (
                    <>
                      <LoaderCircle className="mr-2 size-4 animate-spin" />
                      Saving profile…
                    </>
                  ) : (
                    "Save profile"
                  )}
                </Button>
              </form>

              <form
                onSubmit={saveDonationDate}
                className="space-y-3 border-t border-black/5 pt-5"
              >
                <div className="space-y-2">
                  <Label htmlFor="last-donation-date">Last donation date</Label>
                  <Input
                    id="last-donation-date"
                    type="date"
                    value={lastDonationDate}
                    onChange={(event) =>
                      setLastDonationDate(event.target.value)
                    }
                    className="h-12 rounded-xl"
                  />
                </div>

                <Button
                  type="submit"
                  variant="outline"
                  disabled={busy}
                  className="h-11 w-full rounded-xl"
                >
                  {savingDate ? (
                    <>
                      <LoaderCircle className="mr-2 size-4 animate-spin" />
                      Saving date…
                    </>
                  ) : (
                    "Save donation date"
                  )}
                </Button>
              </form>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-[#fff1ef] px-3 py-2 text-sm text-[#b93229]"
                >
                  {error}
                </p>
              )}

              {success && (
                <p
                  role="status"
                  className="rounded-xl bg-[#e8f5ee] px-3 py-2 text-sm text-[#226b55]"
                >
                  {success}
                </p>
              )}

              <Button
                type="button"
                variant="ghost"
                onClick={handleLogout}
                disabled={busy}
                className="w-full rounded-xl text-[#716c66] hover:bg-[#fff1ef] hover:text-[#b93229]"
              >
                <LogOut className="mr-2 size-4" />
                Log out
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}