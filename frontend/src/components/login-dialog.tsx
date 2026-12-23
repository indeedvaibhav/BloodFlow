import { useRef, useState, type FormEvent } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ArrowRight, Heart, LoaderCircle, X } from "lucide-react"

import { login } from "@/lib/api"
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

type LoginDialogProps = {
  open: boolean
  onClose: () => void
  onSuccess: (name: string) => void
}

export function LoginDialog({
  open,
  onClose,
  onSuccess,
}: LoginDialogProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (!open) return

      gsap.fromTo(
        ".login-card",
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
      const user = await login(email.trim(), password)
      onSuccess(user.name)
      onClose()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not log in. Try again.",
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      ref={dialogRef}
      role="presentation"
      className="fixed inset-0 z-[200] grid place-items-center bg-black/50 p-4 backdrop-blur-sm"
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
        aria-labelledby="login-title"
        className="login-card w-full max-w-md rounded-[28px] border-0 shadow-2xl"
      >
        <CardHeader className="relative pb-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close login"
            className="absolute right-5 top-5 rounded-full p-2 text-[#827c76] transition hover:bg-black/5 hover:text-black disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff1ef] text-[#f04438]">
            <Heart size={22} fill="currentColor" />
          </span>
          <CardTitle id="login-title" className="text-2xl tracking-[-0.05em]">
            Welcome back
          </CardTitle>
          <CardDescription>
            Log in to continue helping your community.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-12 rounded-xl"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password">Password</Label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-12 rounded-xl"
                required
              />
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
                  Logging in…
                </>
              ) : (
                <>
                  Log in <ArrowRight className="ml-2 size-4" />
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
