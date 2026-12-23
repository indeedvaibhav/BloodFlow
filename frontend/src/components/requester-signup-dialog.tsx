import { useState, type FormEvent } from "react"
import { ArrowRight, LoaderCircle, X } from "lucide-react"

import { login } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Props = { open: boolean; onClose: () => void; onSuccess: (name: string) => void }

export function RequesterSignupDialog({ open, onClose, onSuccess }: Props) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [phone, setPhone] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  if (!open) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setLoading(true)
    try {
      const response = await fetch("/api/v1/identity/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim(), email: email.trim(), password, phone: phone.trim() }) })
      if (!response.ok) { const body = await response.json().catch(() => null); throw new Error(body?.message ?? "Could not create your account.") }
      const user = await login(email.trim(), password)
      onSuccess(user.name); onClose()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create your account.") }
    finally { setLoading(false) }
  }

  return <div className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !loading) onClose() }}>
    <Card role="dialog" aria-modal="true" aria-labelledby="requester-signup-title" className="my-auto w-full max-w-lg rounded-[28px] border-0 shadow-2xl">
      <CardHeader className="relative"><button type="button" onClick={onClose} disabled={loading} aria-label="Close account creation" className="absolute right-5 top-5 rounded-full p-2"><X size={18}/></button><CardTitle id="requester-signup-title">Create a requester account</CardTitle><CardDescription>Make an account to request blood and manage donor offers.</CardDescription></CardHeader>
      <CardContent><form onSubmit={submit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="requester-name">Full name</Label><Input id="requester-name" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required/></div>
        <div className="space-y-2"><Label htmlFor="requester-email">Email</Label><Input id="requester-email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></div>
        <div className="space-y-2"><Label htmlFor="requester-phone">Phone</Label><Input id="requester-phone" type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} required/></div>
        <div className="space-y-2"><Label htmlFor="requester-password">Password</Label><Input id="requester-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required/></div>
        {error && <p role="alert" className="rounded-xl bg-[#fff1ef] p-3 text-sm text-[#b93229]">{error}</p>}
        <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl bg-[#f04438] text-white">{loading ? <><LoaderCircle className="mr-2 size-4 animate-spin"/>Creating account…</> : <>Create requester account<ArrowRight className="ml-2 size-4"/></>}</Button>
      </form></CardContent>
    </Card>
  </div>
}
