import { useState } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react"
import { ErrorBanner } from "../../components/states"
import { RequestStatusBadge } from "../../components/status-badge"
import { ApiError } from "../../lib/api/client"
import { createBloodRequest } from "../../lib/api/endpoints"
import type { BloodRequest, BloodType, RequestUrgency } from "../../lib/api/types"
import {
  BLOOD_TYPES,
  formatBloodType,
  formatDate,
  formatRequestCode,
  formatUnits,
  formatUrgency,
} from "../../lib/blood"

type Step = 1 | 2 | 3

export function CreateRequestPage() {
  const [step, setStep] = useState<Step>(1)
  const [bloodType, setBloodType] = useState<BloodType>("O_POSITIVE")
  const [unitsNeeded, setUnitsNeeded] = useState<string>("1")
  const [hospitalName, setHospitalName] = useState("")
  const [city, setCity] = useState("")
  const [stateCode, setStateCode] = useState("")
  const [urgency, setUrgency] = useState<RequestUrgency>("URGENT")
  const [neededBy, setNeededBy] = useState("")

  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState<BloodRequest | null>(null)

  const todayIso = new Date().toISOString().slice(0, 10)

  const validate = (): string | null => {
    const units = Number(unitsNeeded)
    if (!Number.isInteger(units) || units < 1 || units > 20) {
      return "Units needed must be a whole number between 1 and 20."
    }
    if (!hospitalName.trim()) {
      return "Hospital or medical center is required."
    }
    if (hospitalName.trim().length > 120) {
      return "Hospital name must be 120 characters or fewer."
    }
    if (!city.trim()) {
      return "City is required."
    }
    if (city.trim().length > 60) {
      return "City must be 60 characters or fewer."
    }
    if (!stateCode.trim()) {
      return "State is required."
    }
    if (stateCode.trim().length > 60) {
      return "State must be 60 characters or fewer."
    }
    if (neededBy && neededBy < todayIso) {
      return "Needed-by date cannot be in the past."
    }
    return null
  }

  const handleReview = (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    const msg = validate()
    if (msg) {
      setError(msg)
      return
    }
    setStep(2)
  }

  const handlePublish = async () => {
    if (submitting) return
    setError(null)
    setSubmitting(true)
    try {
      const result = await createBloodRequest({
        bloodType,
        unitsNeeded: Number(unitsNeeded),
        hospitalName,
        city,
        state: stateCode,
        urgency,
        neededBy: neededBy || null,
      })
      setCreated(result)
      setStep(3)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to publish your blood request. Please try again.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-[760px] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/app/requester"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--bf-ink-muted)] hover:text-[var(--bf-ink)]"
          >
            <ArrowLeft size={14} />
            <span>Back to overview</span>
          </Link>
          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-[var(--bf-ink)] sm:text-[32px]">
            Create blood request
          </h1>
          <p className="mt-1 text-[15px] text-[var(--bf-ink-muted)]">
            Publish a clear request so compatible donors nearby can send an offer.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--bf-border)] bg-[var(--bf-surface-tint)] px-3 py-1.5 text-[12px] font-medium text-[var(--bf-ink-muted)]">
          <Lock size={13} className="text-[var(--bf-success)]" />
          <span>Phone &amp; email stay private until acceptance</span>
        </span>
      </div>

      {/* 3-step indicator matching create_blood_request */}
      <ol
        className="grid grid-cols-3 gap-2.5"
        aria-label="Request creation steps"
      >
        {[
          { num: 1, label: "1. Request details" },
          { num: 2, label: "2. Review" },
          { num: 3, label: "3. Published" },
        ].map((item) => {
          const active = step === item.num
          const done = step > item.num
          return (
            <li
              key={item.num}
              className={`rounded-xl border px-3 py-2.5 text-[13px] font-medium transition-colors ${
                active
                  ? "border-[var(--bf-primary)] bg-[var(--bf-surface-tint)] text-[var(--bf-ink)]"
                  : done
                    ? "border-[var(--bf-success-border)] bg-[var(--bf-success-bg)]/60 text-[#005C43]"
                    : "border-[var(--bf-border)] bg-white text-[var(--bf-ink-muted)]"
              }`}
            >
              {item.label}
            </li>
          )
        })}
      </ol>

      {error && <ErrorBanner message={error} />}

      {/* Step 1: Details */}
      {step === 1 && (
        <form onSubmit={handleReview} className="bf-card space-y-5 p-6 sm:p-7" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="req-blood-type" className="mb-1.5 block text-[13px] font-medium">
                Blood group <span className="text-[var(--bf-primary)]">*</span>
              </label>
              <select
                id="req-blood-type"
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
              <label htmlFor="req-units" className="mb-1.5 block text-[13px] font-medium">
                Units needed <span className="text-[var(--bf-primary)]">*</span>
              </label>
              <input
                id="req-units"
                type="number"
                min={1}
                max={20}
                step={1}
                className="bf-input"
                value={unitsNeeded}
                onChange={(e) => setUnitsNeeded(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="req-hospital" className="mb-1.5 block text-[13px] font-medium">
              Hospital or medical center <span className="text-[var(--bf-primary)]">*</span>
            </label>
            <input
              id="req-hospital"
              type="text"
              maxLength={120}
              className="bf-input"
              placeholder="e.g. City General Hospital"
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="req-city" className="mb-1.5 block text-[13px] font-medium">
                City <span className="text-[var(--bf-primary)]">*</span>
              </label>
              <input
                id="req-city"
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
              <label htmlFor="req-state" className="mb-1.5 block text-[13px] font-medium">
                State <span className="text-[var(--bf-primary)]">*</span>
              </label>
              <input
                id="req-state"
                type="text"
                maxLength={60}
                className="bf-input"
                placeholder="e.g. Maharashtra"
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="req-urgency" className="mb-1.5 block text-[13px] font-medium">
                Urgency <span className="text-[var(--bf-primary)]">*</span>
              </label>
              <select
                id="req-urgency"
                className="bf-input"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as RequestUrgency)}
              >
                <option value="URGENT">Urgent</option>
                <option value="NORMAL">Normal</option>
              </select>
            </div>

            <div>
              <label htmlFor="req-needed-by" className="mb-1.5 block text-[13px] font-medium">
                Needed-by date <span className="font-normal text-[var(--bf-ink-subtle)]">(optional)</span>
              </label>
              <input
                id="req-needed-by"
                type="date"
                min={todayIso}
                className="bf-input"
                value={neededBy}
                onChange={(e) => setNeededBy(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-end border-t border-[var(--bf-border)] pt-5">
            <button type="submit" className="bf-btn-primary">
              Review request
            </button>
          </div>
        </form>
      )}

      {/* Step 2: Review */}
      {step === 2 && (
        <div className="bf-card space-y-6 p-6 sm:p-7">
          <div>
            <h2 className="text-[18px] font-semibold text-[var(--bf-ink)]">
              Review your request
            </h2>
            <p className="mt-1 text-[14px] text-[var(--bf-ink-muted)]">
              Double-check these details before publishing to compatible donors.
            </p>
          </div>

          <dl className="divide-y divide-[var(--bf-border)] rounded-xl border border-[var(--bf-border)] bg-[var(--bf-app-bg)] px-5 text-[14px]">
            {[
              ["Blood group", formatBloodType(bloodType)],
              ["Units needed", formatUnits(Number(unitsNeeded))],
              ["Hospital or medical center", hospitalName.trim()],
              ["Location", `${city.trim()}, ${stateCode.trim()}`],
              ["Urgency", formatUrgency(urgency)],
              ["Needed-by date", neededBy ? formatDate(neededBy) : "Not specified"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3.5">
                <dt className="text-[var(--bf-ink-muted)]">{label}</dt>
                <dd className="text-right font-semibold text-[var(--bf-ink)]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--bf-border)] pt-5">
            <button
              type="button"
              className="bf-btn-secondary"
              disabled={submitting}
              onClick={() => setStep(1)}
            >
              Edit details
            </button>
            <button
              type="button"
              className="bf-btn-primary"
              disabled={submitting}
              onClick={handlePublish}
            >
              {submitting ? "Publishing…" : "Publish request"}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Published */}
      {step === 3 && created && (
        <div className="bf-card space-y-6 p-7 text-center sm:p-9">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bf-success-bg)] text-[#005C43]">
            <CheckCircle2 size={26} />
          </div>
          <div>
            <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--bf-ink)]">
              Blood request published
            </h2>
            <p className="mt-1.5 text-[14px] text-[var(--bf-ink-muted)]">
              Compatible donors in {created.city}, {created.state} can now see
              this open request and send an offer.
            </p>
          </div>

          <div className="mx-auto flex max-w-[380px] items-center justify-between rounded-xl border border-[var(--bf-border)] bg-[var(--bf-app-bg)] px-4 py-3 text-[14px]">
            <div className="text-left">
              <p className="text-[12px] text-[var(--bf-ink-subtle)]">Request ID</p>
              <p className="font-semibold text-[var(--bf-ink)]">
                {formatRequestCode(created.id)}
              </p>
            </div>
            <RequestStatusBadge status={created.status} />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to={`/app/requests?request=${created.id}`} className="bf-btn-primary">
              View my requests
            </Link>
            <Link to="/app/requester" className="bf-btn-secondary">
              Return to overview
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
