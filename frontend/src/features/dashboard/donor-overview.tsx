import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, Search, UserPlus } from "lucide-react"
import { useAuth } from "../../app/auth-context"
import { EmptyState, ErrorBanner, LoadingCards } from "../../components/states"
import {
  AvailabilityBadge,
  BloodGroupBadge,
  OfferStatusBadge,
  UrgencyBadge,
} from "../../components/status-badge"
import {
  getMyDonationOffers,
  searchOpenBloodRequests,
} from "../../lib/api/endpoints"
import type { BloodRequest, MyDonationOffer } from "../../lib/api/types"
import { formatBloodType, formatDate, formatUnits } from "../../lib/blood"

export function DonorOverview() {
  const { user, donorProfile, donorProfileLoaded } = useAuth()
  const [offers, setOffers] = useState<MyDonationOffer[]>([])
  const [nearbyRequests, setNearbyRequests] = useState<BloodRequest[]>([])
  const [nearbyTotal, setNearbyTotal] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const myOffers = await getMyDonationOffers()
      setOffers(myOffers)

      if (donorProfile) {
        const page = await searchOpenBloodRequests(
          donorProfile.bloodType,
          donorProfile.city,
          donorProfile.state,
          0,
          6,
        )
        const filtered = page.content.filter((req) => req.requesterId !== user?.id)
        setNearbyRequests(filtered)
        setNearbyTotal(filtered.length < page.content.length ? page.totalElements - (page.content.length - filtered.length) : page.totalElements)
      } else {
        setNearbyRequests([])
        setNearbyTotal(0)
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load donor dashboard.",
      )
    } finally {
      setLoading(false)
    }
  }, [donorProfile, user?.id])

  useEffect(() => {
    if (donorProfileLoaded) {
      loadData()
    }
  }, [donorProfileLoaded, loadData])

  const pendingOffers = offers.filter((o) => o.offerStatus === "PENDING")
  const acceptedOffers = offers.filter((o) => o.offerStatus === "ACCEPTED")

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[var(--bf-ink)] sm:text-[32px]">
            Donor overview
          </h1>
          <p className="mt-1 text-[15px] text-[var(--bf-ink-muted)]">
            Manage your availability and respond to open requests nearby.
          </p>
        </div>

        <Link to="/app/requests/browse" className="bf-btn-primary">
          <Search size={16} />
          <span>Browse requests</span>
        </Link>
      </div>

      {/* Incomplete profile prompt */}
      {donorProfileLoaded && !donorProfile && (
        <div className="bf-card flex flex-wrap items-center justify-between gap-4 border-[var(--bf-warning-border)] bg-[var(--bf-warning-bg)]/55 p-5">
          <div>
            <h2 className="text-[16px] font-semibold text-[#5C3100]">
              Complete your donor profile
            </h2>
            <p className="mt-1 text-[14px] text-[#7A4400]">
              Add your blood group, city, and state before offering to donate to
              open blood requests.
            </p>
          </div>
          <Link to="/app/profile#donor" className="bf-btn-primary">
            <UserPlus size={16} />
            <span>Set up donor profile</span>
          </Link>
        </div>
      )}

      {/* 5-tile KPI strip matching newer donor_discovery_profile */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <div className="bf-card p-4">
          <p className="text-[12px] font-medium text-[var(--bf-ink-muted)]">
            Availability
          </p>
          <div className="mt-2.5">
            {donorProfile ? (
              <AvailabilityBadge available={donorProfile.available} />
            ) : (
              <span className="text-[13px] font-medium text-[var(--bf-ink-subtle)]">
                Not set
              </span>
            )}
          </div>
        </div>
        <div className="bf-card p-4">
          <p className="text-[12px] font-medium text-[var(--bf-ink-muted)]">
            Blood group
          </p>
          <p className="mt-2 text-[22px] font-semibold text-[var(--bf-primary)]">
            {donorProfile ? formatBloodType(donorProfile.bloodType) : "—"}
          </p>
        </div>
        <div className="bf-card p-4">
          <p className="text-[12px] font-medium text-[var(--bf-ink-muted)]">
            Nearby requests
          </p>
          <p className="mt-2 text-[22px] font-semibold text-[var(--bf-ink)]">
            {loading ? "—" : donorProfile ? Math.max(0, nearbyTotal) : "—"}
          </p>
        </div>
        <div className="bf-card p-4">
          <p className="text-[12px] font-medium text-[var(--bf-ink-muted)]">
            Pending offers
          </p>
          <p className="mt-2 text-[22px] font-semibold text-[#8A4B00]">
            {loading ? "—" : pendingOffers.length}
          </p>
        </div>
        <div className="bf-card p-4">
          <p className="text-[12px] font-medium text-[var(--bf-ink-muted)]">
            Accepted offers
          </p>
          <p className="mt-2 text-[22px] font-semibold text-[#005C43]">
            {loading ? "—" : acceptedOffers.length}
          </p>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {/* Accepted offers with authorized requester contact */}
      {acceptedOffers.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold text-[var(--bf-ink)]">
              Accepted matches
            </h2>
            <Link
              to="/app/offers"
              className="text-[13px] font-semibold text-[var(--bf-primary)] hover:underline"
            >
              View all offers
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {acceptedOffers.slice(0, 2).map((offer) => (
              <article
                key={offer.offerId}
                className="bf-card border-[var(--bf-success-border)] p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <OfferStatusBadge status={offer.offerStatus} />
                  <BloodGroupBadge bloodType={offer.bloodType} size="sm" />
                </div>
                <h3 className="mt-3 text-[16px] font-semibold text-[var(--bf-ink)]">
                  {offer.hospitalName}
                </h3>
                <p className="text-[13px] text-[var(--bf-ink-muted)]">
                  {offer.city}, {offer.state}
                </p>
                <div className="mt-3 rounded-xl bg-[var(--bf-success-bg)]/70 px-3.5 py-2.5 text-[13px] text-[#004431] space-y-0.5">
                  <p className="font-semibold">
                    {offer.requesterName ?? "Requester"}
                    {offer.requesterPhone ? ` · ${offer.requesterPhone}` : ""}
                  </p>
                  {offer.requesterEmail && (
                    <p className="truncate text-[12px] text-[#005C43]">
                      {offer.requesterEmail}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex justify-end border-t border-[var(--bf-border)] pt-3">
                  <Link
                    to="/app/offers"
                    className="bf-btn-secondary !min-h-[34px] !px-3 !text-[13px]"
                  >
                    View offer details
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Nearby compatible requests */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-[var(--bf-ink)]">
            {donorProfile
              ? `Requests near ${donorProfile.city}, ${donorProfile.state}`
              : "Nearby requests"}
          </h2>
          <Link
            to="/app/requests/browse"
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--bf-primary)] hover:underline"
          >
            <span>See all requests</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <LoadingCards count={2} />
        ) : !donorProfile ? (
          <EmptyState
            title="Donor profile needed"
            description="Complete your donor profile so BloodFlow can show open requests matching your blood group and location."
            action={
              <Link to="/app/profile#donor" className="bf-btn-primary">
                Complete donor profile
              </Link>
            }
          />
        ) : nearbyRequests.length === 0 ? (
          <EmptyState
            title="No matching open requests right now"
            description={`There are currently no open ${formatBloodType(donorProfile.bloodType)} requests in ${donorProfile.city}, ${donorProfile.state}. You can still browse other cities or blood groups.`}
            action={
              <Link to="/app/requests/browse" className="bf-btn-secondary">
                Browse requests
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {nearbyRequests.slice(0, 4).map((req) => (
              <article key={req.id} className="bf-card flex flex-col p-5">
                <div className="flex items-center justify-between gap-3">
                  <UrgencyBadge urgency={req.urgency} />
                  <BloodGroupBadge bloodType={req.bloodType} size="sm" />
                </div>
                <h3 className="mt-3 text-[16px] font-semibold text-[var(--bf-ink)]">
                  {req.hospitalName}
                </h3>
                <p className="mt-1 text-[13px] text-[var(--bf-ink-muted)]">
                  {formatUnits(req.unitsNeeded)}
                  {req.neededBy ? ` · Needed ${formatDate(req.neededBy)}` : ""}
                </p>
                <div className="mt-5 flex justify-end border-t border-[var(--bf-border)] pt-3.5">
                  <Link
                    to="/app/requests/browse"
                    className="bf-btn-primary !min-h-[36px] !px-4 !text-[13px]"
                  >
                    Review &amp; offer
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
