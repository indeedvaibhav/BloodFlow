import { useRef, useState, type FormEvent } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ArrowRight, Droplet, LoaderCircle, X } from "lucide-react"

import {
  createBloodRequest,
  type BloodRequest,
  type BloodType,
  type RequestUrgency,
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

type BloodRequestDialogProps = {
  open: boolean
  onClose: () => void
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

export function BloodRequestDialog({
  open,
  onClose,
}: BloodRequestDialogProps) {
  const [bloodType, setBloodType] = useState<BloodType>("O_POSITIVE")
  const [unitsNeeded, setUnitsNeeded] = useState("1")
  const [hospitalName, setHospitalName] = useState("")
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [urgency, setUrgency] = useState<RequestUrgency>("NORMAL")
  const [neededBy, setNeededBy] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [createdRequest, setCreatedRequest] = useState<BloodRequest | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (!open) return

      gsap.fromTo(
        ".blood-request-card",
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
      if (!sessionStorage.getItem("bloodflow.accessToken")) {
        throw new Error("Log in before creating a blood request.")
      }

      const request = await createBloodRequest({
        bloodType,
        unitsNeeded: Number(unitsNeeded),
        hospitalName: hospitalName.trim(),
        city: city.trim(),
        state: state.trim(),
        urgency,
        neededBy: neededBy || null,
      })

      setCreatedRequest(request)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not create the request. Please try again.",
      )
    } finally {
      setLoading(false)
    }
  }

  function closeDialog() {
    if (loading) return
    setCreatedRequest(null)
    setError("")
    onClose()
  }

  return (
    <div
      ref={dialogRef}
      role="presentation"
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDialog()
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") closeDialog()
      }}
    >
      <Card
        role="dialog"
        aria-modal="true"
        aria-labelledby="blood-request-title"
        className="blood-request-card my-auto w-full max-w-lg rounded-[28px] border-0 shadow-2xl"
      >
        <CardHeader className="relative pb-2">
          <button
            type="button"
            onClick={closeDialog}
            disabled={loading}
            aria-label="Close blood request form"
            className="absolute right-5 top-5 rounded-full p-2 text-[#827c76] transition hover:bg-black/5 hover:text-black disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff1ef] text-[#f04438]">
            <Droplet size={22} />
          </span>
          <CardTitle
            id="blood-request-title"
            className="text-2xl tracking-[-0.05em]"
          >
            Request blood
          </CardTitle>
          <CardDescription>
            Share the details so nearby donors can find your request.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {createdRequest ? (
            <div className="space-y-4">
              <div
                role="status"
                className="rounded-2xl border border-[#258466]/15 bg-[#e8f5ee] p-4 text-sm text-[#226b55]"
              >
                Request #{createdRequest.id} was created. Its status is{" "}
                <strong>{createdRequest.status}</strong>.
              </div>

              <div className="rounded-2xl border border-black/5 bg-[#faf8f5] p-4 text-sm">
                <p className="font-semibold">
                  {createdRequest.bloodType.replace("_", " ")} ·{" "}
                  {createdRequest.unitsNeeded} unit
                  {createdRequest.unitsNeeded === 1 ? "" : "s"}
                </p>
                <p className="mt-1 text-[#716c66]">
                  {createdRequest.hospitalName}, {createdRequest.city},{" "}
                  {createdRequest.state}
                </p>
              </div>

              <Button
                type="button"
                onClick={closeDialog}
                className="h-12 w-full rounded-xl bg-[#f04438] text-white hover:bg-[#d9362b]"
              >
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="request-blood-type">Blood type</Label>
                  <select
                    id="request-blood-type"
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

                <div className="space-y-2">
                  <Label htmlFor="request-units">Units needed</Label>
                  <Input
                    id="request-units"
                    type="number"
                    min="1"
                    value={unitsNeeded}
                    onChange={(event) => setUnitsNeeded(event.target.value)}
                    className="h-12 rounded-xl"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="request-hospital">Hospital</Label>
                <Input
                  id="request-hospital"
                  value={hospitalName}
                  onChange={(event) => setHospitalName(event.target.value)}
                  placeholder="Hospital or medical center"
                  className="h-12 rounded-xl"
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="request-city">City</Label>
                  <Input
                    id="request-city"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    placeholder="e.g. Pune"
                    className="h-12 rounded-xl"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="request-state">State</Label>
                  <Input
                    id="request-state"
                    value={state}
                    onChange={(event) => setState(event.target.value)}
                    placeholder="e.g. Maharashtra"
                    className="h-12 rounded-xl"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="request-urgency">Urgency</Label>
                  <select
                    id="request-urgency"
                    value={urgency}
                    onChange={(event) =>
                      setUrgency(event.target.value as RequestUrgency)
                    }
                    className="h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="request-needed-by">
                    Needed by <span className="text-[#827c76]">(optional)</span>
                  </Label>
                  <Input
                    id="request-needed-by"
                    type="date"
                    value={neededBy}
                    onChange={(event) => setNeededBy(event.target.value)}
                    className="h-12 rounded-xl"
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
                    Sending request…
                  </>
                ) : (
                  <>
                    Submit blood request
                    <ArrowRight className="ml-2 size-4" />
                  </>
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}