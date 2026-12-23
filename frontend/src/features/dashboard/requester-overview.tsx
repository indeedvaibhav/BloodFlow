import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, Plus, Users } from "lucide-react"
import { useAuth } from "../../app/auth-context"
import { EmptyState, ErrorBanner, LoadingCards } from "../../components/states"
import {
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from "../../components/status-badge"
import {
  getMyBloodRequests,
  getOffersForRequest,
} from "../../lib/api/endpoints"
import type { BloodRequest, DonationOffer } from "../../lib/api/types"
import { formatDate, formatRequestCode, formatUnits } from "../../lib/blood"

export function RequesterOverview() {
  const { user } = useAuth()
  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [offersByRequest, setOffersByRequest] = useState<Record<number, DonationOffer[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await getMyBloodRequests()
      setRequests(list)

      // Fetch offers for active requests so counts reflect live backend state
      const activeRequests = list.filter(
        (req) => req.status === "OPEN" || req.status === "MATCHED",
      )
      const entries = await Promise.all(
        activeRequests.slice(0, 12).map(async (req) => {
          try {
            const offers = await getOffersForRequest(req.id)
            return [req.id, offers] as const
          } catch {
            return [req.id, [] as DonationOffer[]] as const
          }
        }),
      )
      setOffersByRequest(Object.fromEntries(entries))
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load your requests.",
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const activeCount = requests.filter(
    (r) => r.status === "OPEN" || r.status === "MATCHED",
  ).length
  const allOffers = Object.values(offersByRequest).flat()
  const pendingOffersCount = allOffers.filter((o) => o.status === "PENDING").length
  const acceptedOffersCount = allOffers.filter((o) => o.status === "ACCEPTED").length

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[var(--bf-ink)] sm:text-[32px]">
            Requester overview
          </h1>
          <p className="mt-1 text-[15px] text-[var(--bf-ink-muted)]">
            {user?.name ? `Welcome back, ${user.name}. ` : ""}
            Track your blood requests and review incoming donor offers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/app/donors/search" className="bf-btn-secondary">
            <Users size={16} />
            <span>Find donors</span>
          </Link>
          <Link to="/app/requests/new" className="bf-btn-primary">
            <Plus size={16} />
            <span>Create a blood request</span>
          </Link>
        </div>
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="bf-card p-5">
          <p className="text-[13px] font-medium text-[var(--bf-ink-muted)]">
            Active requests
          </p>
          <p className="mt-2 text-[28px] font-semibold tracking-tight text-[var(--bf-ink)]">
            {loading ? "—" : activeCount}
          </p>
        </div>
        <div className="bf-card p-5">
          <p className="text-[13px] font-medium text-[var(--bf-ink-muted)]">
            Pending offers
          </p>
          <p className="mt-2 text-[28px] font-semibold tracking-tight text-[#8A4B00]">
            {loading ? "—" : pendingOffersCount}
          </p>
        </div>
        <div className="bf-card p-5">
          <p className="text-[13px] font-medium text-[var(--bf-ink-muted)]">
            Accepted offers
          </p>
          <p className="mt-2 text-[28px] font-semibold tracking-tight text-[#005C43]">
            {loading ? "—" : acceptedOffersCount}
          </p>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-[var(--bf-ink)]">
            Recent requests
          </h2>
          <Link
            to="/app/requests"
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--bf-primary)] hover:underline"
          >
            <span>View all requests</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <LoadingCards count={3} />
        ) : requests.length === 0 ? (
          <EmptyState
            title="No blood requests yet"
            description="Create your first blood request to publish it for compatible donors in your city and state."
            action={
              <Link to="/app/requests/new" className="bf-btn-primary">
                <Plus size={16} />
                <span>Create a blood request</span>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {requests.slice(0, 6).map((req) => {
              const offers = offersByRequest[req.id]
              const offerCountLabel = offers
                ? `${offers.length} ${offers.length === 1 ? "offer" : "offers"}`
                : null
              return (
                <article key={req.id} className="bf-card flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <BloodGroupBadge bloodType={req.bloodType} size="lg" />
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium text-[var(--bf-ink-subtle)]">
                          {formatRequestCode(req.id)}
                        </p>
                        <h3 className="truncate text-[16px] font-semibold text-[var(--bf-ink)]">
                          {req.hospitalName}
                        </h3>
                        <p className="truncate text-[13px] text-[var(--bf-ink-muted)]">
                          {req.city}, {req.state}
                        </p>
                      </div>
                    </div>
                    <RequestStatusBadge status={req.status} />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-[var(--bf-ink-muted)]">
                    <UrgencyBadge urgency={req.urgency} />
                    <span>·</span>
                    <span>{formatUnits(req.unitsNeeded)}</span>
                    {req.neededBy && (
                      <>
                        <span>·</span>
                        <span>Needed by {formatDate(req.neededBy)}</span>
                      </>
                    )}
                    {offerCountLabel && (
                      <>
                        <span>·</span>
                        <span className="font-medium text-[var(--bf-ink)]">
                          {offerCountLabel}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="mt-5 flex justify-end border-t border-[var(--bf-border)] pt-3.5">
                    <Link
                      to={`/app/requests?request=${req.id}`}
                      className="bf-btn-secondary !min-h-[36px] !px-3.5 !text-[13px]"
                    >
                      Review request &amp; offers
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
