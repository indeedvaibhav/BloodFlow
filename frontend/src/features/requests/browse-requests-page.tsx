import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { CheckCircle2, Search } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "../../app/auth-context"
import { ConfirmDialog } from "../../components/confirm-dialog"
import { EmptyState, ErrorBanner, LoadingCards } from "../../components/states"
import {
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from "../../components/status-badge"
import { ApiError } from "../../lib/api/client"
import {
  createDonationOffer,
  getMyDonationOffers,
  searchOpenBloodRequests,
} from "../../lib/api/endpoints"
import type { BloodRequest, BloodType, RequestUrgency } from "../../lib/api/types"
import {
  BLOOD_TYPES,
  formatBloodType,
  formatDate,
  formatRequestCode,
  formatUnits,
} from "../../lib/blood"

const PAGE_SIZE = 12

export function BrowseRequestsPage() {
  const { user, donorProfile, donorProfileLoaded } = useAuth()

  const [bloodType, setBloodType] = useState<BloodType>(
    donorProfile?.bloodType ?? "O_POSITIVE",
  )
  const [city, setCity] = useState(donorProfile?.city ?? "")
  const [stateCode, setStateCode] = useState(donorProfile?.state ?? "")
  const [urgencyFilter, setUrgencyFilter] = useState<"ALL" | RequestUrgency>("ALL")

  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [offeredRequestIds, setOfferedRequestIds] = useState<Set<number>>(new Set())
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [hasSearched, setHasSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeQuery, setActiveQuery] = useState<{
    bloodType: BloodType
    city: string
    state: string
  } | null>(null)

  const [confirmTarget, setConfirmTarget] = useState<BloodRequest | null>(null)
  const [offerSubmitting, setOfferSubmitting] = useState(false)
  const [offerError, setOfferError] = useState<string | null>(null)
  const [lastOfferedId, setLastOfferedId] = useState<number | null>(null)

  // Prefill from donor profile once loaded
  useEffect(() => {
    if (donorProfile && !city && !stateCode) {
      setBloodType(donorProfile.bloodType)
      setCity(donorProfile.city)
      setStateCode(donorProfile.state)
    }
  }, [donorProfile, city, stateCode])

  const loadExistingOffers = useCallback(async () => {
    try {
      const myOffers = await getMyDonationOffers()
      const activeIds = new Set(
        myOffers
          .filter((o) => o.offerStatus === "PENDING" || o.offerStatus === "ACCEPTED")
          .map((o) => o.requestId),
      )
      setOfferedRequestIds(activeIds)
    } catch {
      // Non-fatal
    }
  }, [])

  useEffect(() => {
    loadExistingOffers()
  }, [loadExistingOffers])

  const runSearch = useCallback(
    async (
      query: { bloodType: BloodType; city: string; state: string },
      pageIndex = 0,
      append = false,
    ) => {
      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
        setHasSearched(true)
      }
      setError(null)
      try {
        const result = await searchOpenBloodRequests(
          query.bloodType,
          query.city,
          query.state,
          pageIndex,
          PAGE_SIZE,
        )
        const others = result.content.filter((r) => r.requesterId !== user?.id)
        setRequests((prev) => (append ? [...prev, ...others] : others))
        setPage(result.number)
        setTotalPages(result.totalPages)
        setActiveQuery(query)
      } catch (err) {
        if (!append) setRequests([])
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load open requests right now.",
        )
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [user?.id],
  )

  // Auto-run search once if donor profile is ready
  useEffect(() => {
    if (donorProfileLoaded && donorProfile && !hasSearched) {
      runSearch({
        bloodType: donorProfile.bloodType,
        city: donorProfile.city,
        state: donorProfile.state,
      })
    }
  }, [donorProfileLoaded, donorProfile, hasSearched, runSearch])

  const handleSubmitSearch = (event: React.FormEvent) => {
    event.preventDefault()
    if (!city.trim() || !stateCode.trim()) {
      setError("Enter both a city and state to browse open requests.")
      return
    }
    runSearch({
      bloodType,
      city: city.trim(),
      state: stateCode.trim(),
    })
  }

  const handleConfirmOffer = async () => {
    if (!confirmTarget || offerSubmitting) return
    setOfferSubmitting(true)
    setOfferError(null)
    try {
      await createDonationOffer(confirmTarget.id)
      setOfferedRequestIds((prev) => new Set(prev).add(confirmTarget.id))
      setLastOfferedId(confirmTarget.id)
      toast.success("Donation offer sent.")
      setConfirmTarget(null)
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Unable to submit donation offer right now."
      setOfferError(msg)
      toast.error(msg)
      setConfirmTarget(null)
    } finally {
      setOfferSubmitting(false)
    }
  }

  const visibleRequests =
    urgencyFilter === "ALL"
      ? requests
      : requests.filter((req) => req.urgency === urgencyFilter)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[var(--bf-ink)] sm:text-[32px]">
            Browse open blood requests
          </h1>
          <p className="mt-1 text-[15px] text-[var(--bf-ink-muted)]">
            Send a donation offer to open requests matching your blood type and
            location.
          </p>
        </div>

        <Link to="/app/offers" className="bf-btn-secondary">
          My offers
        </Link>
      </div>

      {donorProfileLoaded && !donorProfile && (
        <div className="bf-card flex flex-wrap items-center justify-between gap-4 border-[var(--bf-warning-border)] bg-[var(--bf-warning-bg)]/55 p-4 text-[14px]">
          <span className="text-[#5C3100]">
            Complete your donor profile before sending a donation offer.
          </span>
          <Link to="/app/profile#donor" className="bf-btn-primary !min-h-[36px] !px-4 !text-[13px]">
            Complete profile
          </Link>
        </div>
      )}

      {/* Filter bar */}
      <form
        onSubmit={handleSubmitSearch}
        className="bf-card grid gap-3.5 p-5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
      >
        <div className="lg:col-span-2">
          <label htmlFor="browse-blood-type" className="mb-1.5 block text-[13px] font-medium">
            Blood group
          </label>
          <select
            id="browse-blood-type"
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

        <div className="lg:col-span-3">
          <label htmlFor="browse-city" className="mb-1.5 block text-[13px] font-medium">
            City
          </label>
          <input
            id="browse-city"
            type="text"
            className="bf-input"
            placeholder="e.g. Pune"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
          />
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="browse-state" className="mb-1.5 block text-[13px] font-medium">
            State
          </label>
          <input
            id="browse-state"
            type="text"
            className="bf-input"
            placeholder="e.g. Maharashtra"
            value={stateCode}
            onChange={(e) => setStateCode(e.target.value)}
            required
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="browse-urgency" className="mb-1.5 block text-[13px] font-medium">
            Urgency
          </label>
          <select
            id="browse-urgency"
            className="bf-input"
            value={urgencyFilter}
            onChange={(e) =>
              setUrgencyFilter(e.target.value as "ALL" | RequestUrgency)
            }
          >
            <option value="ALL">All urgencies</option>
            <option value="URGENT">Urgent</option>
            <option value="NORMAL">Normal</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="bf-btn-primary w-full min-h-[44px]"
          >
            <Search size={15} />
            <span>{loading ? "Searching…" : "Search"}</span>
          </button>
        </div>
      </form>

      {lastOfferedId && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--bf-success-border)] bg-[var(--bf-success-bg)] px-4 py-3 text-[14px] text-[#004431]"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 size={17} />
            <span>
              Your donation offer for {formatRequestCode(lastOfferedId)} was sent.
            </span>
          </span>
          <Link to="/app/offers" className="font-semibold underline">
            View My offers
          </Link>
        </div>
      )}

      {offerError && <ErrorBanner message={offerError} />}
      {error && <ErrorBanner message={error} />}

      {loading ? (
        <LoadingCards count={3} />
      ) : !hasSearched ? (
        <EmptyState
          title="Search open requests"
          description="Select a blood group, city, and state to discover open blood requests nearby."
          icon={<Search size={20} />}
        />
      ) : visibleRequests.length === 0 && !error ? (
        <EmptyState
          title="No open requests found"
          description="Try a different city, state, blood group, or urgency filter."
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {visibleRequests.map((req) => {
              const alreadyOffered = offeredRequestIds.has(req.id)
              return (
                <article key={req.id} className="bf-card flex flex-col p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <UrgencyBadge urgency={req.urgency} />
                      <RequestStatusBadge status={req.status} />
                    </div>
                    <BloodGroupBadge bloodType={req.bloodType} size="sm" />
                  </div>

                  <h2 className="mt-3.5 text-[17px] font-semibold text-[var(--bf-ink)]">
                    {req.hospitalName}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[var(--bf-ink-muted)]">
                    {req.city}, {req.state} · {formatRequestCode(req.id)}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-[var(--bf-ink-muted)]">
                    <span>
                      Units:{" "}
                      <strong className="font-semibold text-[var(--bf-ink)]">
                        {formatUnits(req.unitsNeeded)}
                      </strong>
                    </span>
                    <span>
                      Needed by:{" "}
                      <strong className="font-semibold text-[var(--bf-ink)]">
                        {formatDate(req.neededBy)}
                      </strong>
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--bf-border)] pt-3.5">
                    {alreadyOffered ? (
                      <>
                        <span className="text-[13px] font-medium text-[#005C43]">
                          Offer sent
                        </span>
                        <Link
                          to="/app/offers"
                          className="bf-btn-secondary !min-h-[36px] !px-3.5 !text-[13px]"
                        >
                          View in My offers
                        </Link>
                      </>
                    ) : (
                      <>
                        <span className="text-[12px] text-[var(--bf-ink-subtle)]">
                          Contact shared if accepted
                        </span>
                        <button
                          type="button"
                          className="bf-btn-primary !min-h-[36px] !px-4 !text-[13px]"
                          onClick={() => {
                            setOfferError(null)
                            setConfirmTarget(req)
                          }}
                        >
                          Offer to donate
                        </button>
                      </>
                    )}
                  </div>
                </article>
              )
            })}
          </div>

          {activeQuery && page + 1 < totalPages && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                className="bf-btn-secondary"
                disabled={loadingMore}
                onClick={() => runSearch(activeQuery, page + 1, true)}
              >
                {loadingMore ? "Loading…" : "Load more requests"}
              </button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Confirm donation offer"
        description="Your contact details remain private until the requester accepts your offer."
        confirmLabel="Send offer"
        loading={offerSubmitting}
        onConfirm={handleConfirmOffer}
        onClose={() => setConfirmTarget(null)}
      >
        {confirmTarget && (
          <div className="rounded-xl border border-[var(--bf-border)] bg-[var(--bf-app-bg)] p-4 text-[14px] space-y-1.5">
            <p className="font-semibold text-[var(--bf-ink)]">
              {confirmTarget.hospitalName}
            </p>
            <p className="text-[var(--bf-ink-muted)]">
              {confirmTarget.city}, {confirmTarget.state} ·{" "}
              {formatBloodType(confirmTarget.bloodType)} ·{" "}
              {formatUnits(confirmTarget.unitsNeeded)}
            </p>
            <p className="text-[13px] text-[var(--bf-ink-subtle)]">
              {formatRequestCode(confirmTarget.id)} · Needed by{" "}
              {formatDate(confirmTarget.neededBy)}
            </p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  )
}
