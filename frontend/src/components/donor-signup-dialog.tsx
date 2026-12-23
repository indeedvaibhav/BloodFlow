import { useRef, useState, type FormEvent } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ArrowRight, Heart, LoaderCircle, X } from "lucide-react"

import { login, type BloodType } from "@/lib/api"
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

type DonorSignupDialogProps = {
  open: boolean
  onClose: () => void
  onSuccess: (name: string) => void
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

export function DonorSignupDialog({
  open,
  onClose,
  onSuccess,
}: DonorSignupDialogProps) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [phone, setPhone] = useState("")
  const [bloodType, setBloodType] = useState<BloodType>("O_POSITIVE")
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (!open) return

      gsap.fromTo(
        ".donor-signup-card",
        { y: 22, scale: 0.97, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.38, ease: "power3.out" },
      )
    },
    { scope: dialogRef, dependencies: [open] },
  )

  if (!open) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setLoading(true)

    try {
      const registration = await fetch("/api/v1/identity/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
        }),
      })

      // A 409 means this email may already have been registered during
      // an earlier attempt. Try logging in so profile creation can be retried.
      if (!registration.ok && registration.status !== 409) {
        const body = await registration.json().catch(() => null)
        throw new Error(body?.message ?? "Could not create your account.")
      }

      const user = await login(email.trim(), password)
      const token = user.accessToken

      if (!token) {
        throw new Error("Login succeeded, but no access token was returned.")
      }

      const profile = await fetch("/api/v1/donors/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bloodType,
          city: city.trim(),
          state: state.trim(),
        }),
      })

      if (!profile.ok) {
        const body = await profile.json().catch(() => null)
        throw new Error(body?.message ?? "Could not save the donor profile.")
      }

      onSuccess(user.name)
      onClose()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Signup failed. Please try again.",
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      ref={dialogRef}
      role="presentation"
      className="fixed inset-0 z-[200] grid place-items-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onClose()
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !loading) onClose()
      }}
    >
      <Card
        role="dialog"
        aria-modal="true"
        aria-labelledby="donor-signup-title"
        className="donor-signup-card my-auto w-full max-w-lg rounded-[28px] border-0 shadow-2xl"
      >
        <CardHeader className="relative pb-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close donor signup"
            className="absolute right-5 top-5 rounded-full p-2 text-[#827c76] transition hover:bg-black/5 hover:text-black disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff1ef] text-[#f04438]">
            <Heart size={22} />
          </span>
          <CardTitle
            id="donor-signup-title"
            className="text-2xl tracking-[-0.05em]"
          >
            Become someone’s hero
          </CardTitle>
          <CardDescription>
            Create your account and donor profile to help people nearby.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="donor-name">Full name</Label>
              <Input
                id="donor-name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                className="h-12 rounded-xl"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="donor-email">Email</Label>
                <Input
                  id="donor-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="h-12 rounded-xl"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="donor-phone">Phone</Label>
                <Input
                  id="donor-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="9876543210"
                  className="h-12 rounded-xl"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="donor-password">Password</Label>
              <Input
                id="donor-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create a password"
                minLength={8}
                className="h-12 rounded-xl"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="donor-blood-type">Blood type</Label>
              <select
                id="donor-blood-type"
                value={bloodType}
                onChange={(event) =>
                  setBloodType(event.target.value as BloodType)
                }
                className="h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"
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
                <Label htmlFor="donor-city">City</Label>
                <Input
                  id="donor-city"
                  autoComplete="address-level2"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  placeholder="e.g. Pune"
                  className="h-12 rounded-xl"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="donor-state">State</Label>
                <Input
                  id="donor-state"
                  autoComplete="address-level1"
                  value={state}
                  onChange={(event) => setState(event.target.value)}
                  placeholder="e.g. Maharashtra"
                  className="h-12 rounded-xl"
                  required
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[#fff1ef] px-3 py-2 text-sm text-[#b93229]"
              >
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#f04438] text-white hover:bg-[#d9362b]"
            >
              {loading ? (
                <>
                  <LoaderCircle className="mr-2 size-4 animate-spin" />
                  Creating your profile…
                </>
              ) : (
                <>
                  Join as a donor <ArrowRight className="ml-2 size-4" />
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
