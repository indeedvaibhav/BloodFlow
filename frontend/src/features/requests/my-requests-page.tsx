import { useCallback, useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { ChevronDown, ChevronUp, Phone, Plus, User } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog } from "../../components/confirm-dialog"
import { EmptyState, ErrorBanner, LoadingCards } from "../../components/states"
import {
  BloodGroupBadge,
  OfferStatusBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from "../../components/status-badge"
import { ApiError } from "../../lib/api/client"
import {
  acceptDonationOffer,
  cancelBloodRequest,
  fulfillBloodRequest,
  getMyBloodRequests,
  getOffersForRequest,
} from "../../lib/api/endpoints"
import type { BloodRequest, DonationOffer } from "../../lib/api/types"
import {
  formatBloodType,
  formatDate,
  formatRequestCode,
  formatUnits,
} from "../../lib/blood"

export function MyRequestsPage() {
  const [searchParams] = useSearchParams()
  const focusId = Number(searchParams.get("request") || 0)
  const viewOffers = searchParams.get("view") === "offers"

  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [offersByRequest, setOffersByRequest] = useState<Record<number, DonationOffer[]>>({})
  const [loadingOffers, setLoadingOffers] = useState<Record<number, boolean>>({})
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [acceptTarget, setAcceptTarget] = useState<{
    request: BloodRequest
    offer: DonationOffer
  } | null>(null)
  const [cancelTarget, setCancelTarget] = useState<BloodRequest | null>(null)
  const [fulfillTarget, setFulfillTarget] = useState<BloodRequest | null>(null)
  const [actionLoading, setActionLoading] = useState(false)

  const loadOffers = useCallback(async (requestId: number) => {
    setLoadingOffers((prev) => ({ ...prev, [requestId]: true }))
    try {
      const offers = await getOffersForRequest(requestId)
      setOffersByRequest((prev) => ({ ...prev, [requestId]: offers }))
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Unable to load offers for this request.",
      )
    } finally {
      setLoadingOffers((prev) => ({ ...prev, [requestId]: false }))
    }
  }, [])

  const loadRequests = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await getMyBloodRequests()
      setRequests(list)

      const initialExpanded = new Set<number>()
      if (focusId && list.some((r) => r.id === focusId)) {
        initialExpanded.add(focusId)
      } else if (viewOffers) {
        list
          .filter((r) => r.status === "OPEN" || r.status === "MATCHED")
          .forEach((r) => initialExpanded.add(r.id))
      } else if (list.length > 0) {
        initialExpanded.add(list[0].id)
      }
      setExpanded(initialExpanded)

      await Promise.all(
        Array.from(initialExpanded).map((id) => loadOffers(id)),
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load your blood requests.",
      )
    } finally {
      setLoading(false)
    }
  }, [focusId, viewOffers, loadOffers])

  useEffect(() => {
    loadRequests()
  }, [loadRequests])

  const toggleExpand = (requestId: number) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(requestId)) {
        next.delete(requestId)
      } else {
        next.add(requestId)
        if (!offersByRequest[requestId]) {
          loadOffers(requestId)
        }
      }
      return next
    })
  }

  const handleConfirmAccept = async () => {
    if (!acceptTarget || actionLoading) return
    setActionLoading(true)
    try {
      await acceptDonationOffer(acceptTarget.request.id, acceptTarget.offer.id)
      toast.success("Offer accepted. Donor contact details are now unlocked.")
      setAcceptTarget(null)
      await loadRequests()
      await loadOffers(acceptTarget.request.id)
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Unable to accept this offer. Please refresh and try again.",
      )
      setAcceptTarget(null)
      await loadOffers(acceptTarget.request.id)
    } finally {
      setActionLoading(false)
    }
  }

  const handleConfirmCancel = async () => {
    if (!cancelTarget || actionLoading) return
    setActionLoading(true)
    try {
      await cancelBloodRequest(cancelTarget.id)
      toast.success("Blood request cancelled.")
      setCancelTarget(null)
      await loadRequests()
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Unable to cancel this request.",
      )
      setCancelTarget(null)
    } finally {
      setActionLoading(false)
    }
  }

  const handleConfirmFulfill = async () => {
    if (!fulfillTarget || actionLoading) return
    setActionLoading(true)
    try {
      await fulfillBloodRequest(fulfillTarget.id)
      toast.success("Blood request marked as fulfilled.")
      setFulfillTarget(null)
      await loadRequests()
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Unable to mark request fulfilled.",
      )
      setFulfillTarget(null)
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[var(--bf-ink)] sm:text-[32px]">
            My requests &amp; incoming offers
          </h1>
          <p className="mt-1 text-[15px] text-[var(--bf-ink-muted)]">
            Expand any request to review donor offers and accept a match.
          </p>
        </div>

        <Link to="/app/requests/new" className="bf-btn-primary">
          <Plus size={16} />
          <span>Create request</span>
        </Link>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadRequests} />}

      {loading ? (
        <LoadingCards count={2} />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No blood requests published yet"
          description="When you publish a blood request, incoming offers from compatible donors will appear here."
          action={
            <Link to="/app/requests/new" className="bf-btn-primary">
              <Plus size={16} />
              <span>Create a blood request</span>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const isOpen = expanded.has(req.id)
            const offers = offersByRequest[req.id] ?? []
            const pendingCount = offers.filter((o) => o.status === "PENDING").length
            const isLoadingList = Boolean(loadingOffers[req.id])
            const canMutate = req.status === "OPEN" || req.status === "MATCHED"

            return (
              <article key={req.id} className="bf-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <BloodGroupBadge bloodType={req.bloodType} size="lg" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] font-medium text-[var(--bf-ink-subtle)]">
                          {formatRequestCode(req.id)}
                        </span>
                        <h2 className="text-[17px] font-semibold text-[var(--bf-ink)]">
                          {req.hospitalName} · {req.city}, {req.state}
                        </h2>
                        <UrgencyBadge urgency={req.urgency} />
                        <RequestStatusBadge status={req.status} />
                      </div>
                      <p className="mt-1 text-[13px] text-[var(--bf-ink-muted)]">
                        {formatUnits(req.unitsNeeded)} · Created{" "}
                        {formatDate(req.createdAt)}
                        {req.neededBy ? ` · Needed by ${formatDate(req.neededBy)}` : ""}
                        {offersByRequest[req.id] && (
                          <>
                            {" "}
                            · {offers.length}{" "}
                            {offers.length === 1 ? "offer" : "offers"}
                            {pendingCount > 0 ? ` (${pendingCount} pending)` : ""}
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canMutate && (
                      <>
                        <button
                          type="button"
                          className="bf-btn-secondary !min-h-[36px] !px-3 !text-[13px]"
                          onClick={() => setFulfillTarget(req)}
                        >
                          Mark fulfilled
                        </button>
                        <button
                          type="button"
                          className="bf-btn-secondary !min-h-[36px] !px-3 !text-[13px] !text-[#93000A]"
                          onClick={() => setCancelTarget(req)}
                        >
                          Cancel request
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="bf-btn-secondary !min-h-[36px] !px-3.5 !text-[13px]"
                      aria-expanded={isOpen}
                      onClick={() => toggleExpand(req.id)}
                    >
                      <span>{isOpen ? "Hide offers" : "View offers"}</span>
                      {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-[var(--bf-border)] bg-[var(--bf-app-bg)] p-5">
                    {isLoadingList ? (
                      <p className="text-[14px] text-[var(--bf-ink-muted)]">
                        Loading offers…
                      </p>
                    ) : offers.length === 0 ? (
                      <p className="text-[14px] text-[var(--bf-ink-muted)]">
                        No donor offers received for this request yet.
                      </p>
                    ) : (
                      <div className="grid gap-3.5 md:grid-cols-2">
                        {offers.map((offer) => {
                          const isAccepted = offer.status === "ACCEPTED"
                          return (
                            <div
                              key={offer.id}
                              className={`rounded-xl border bg-white p-4 ${
                                isAccepted
                                  ? "border-[var(--bf-success-border)]"
                                  : "border-[var(--bf-border)]"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                  <BloodGroupBadge
                                    bloodType={offer.donorBloodType}
                                    size="sm"
                                  />
                                  <span className="text-[15px] font-semibold text-[var(--bf-ink)]">
                                    {offer.donorCity}, {offer.donorState}
                                  </span>
                                </div>
                                <OfferStatusBadge status={offer.status} />
                              </div>

                              <p className="mt-2 text-[13px] text-[var(--bf-ink-muted)]">
                                Offered {formatDate(offer.offeredAt)}
                              </p>

                              {isAccepted ? (
                                <div className="mt-3 rounded-lg bg-[var(--bf-success-bg)]/75 px-3.5 py-2.5 text-[13px] text-[#004431] space-y-1">
                                  <p className="flex items-center gap-2 font-semibold">
                                    <User size={14} />
                                    <span>{offer.donorName ?? "Accepted donor"}</span>
                                  </p>
                                  {offer.donorPhone && (
                                    <p className="flex items-center gap-2">
                                      <Phone size={14} />
                                      <span>{offer.donorPhone}</span>
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <p className="mt-3 text-[12px] text-[var(--bf-ink-subtle)]">
                                  Name and phone stay private until accepted.
                                </p>
                              )}

                              {offer.status === "PENDING" && req.status === "OPEN" && (
                                <div className="mt-4 flex justify-end">
                                  <button
                                    type="button"
                                    className="bf-btn-primary !min-h-[36px] !px-4 !text-[13px]"
                                    onClick={() =>
                                      setAcceptTarget({ request: req, offer })
                                    }
                                  >
                                    Accept offer
                                  </button>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      {/* Accept Offer Confirmation */}
      <ConfirmDialog
        open={Boolean(acceptTarget)}
        title="Accept this donation offer?"
        description="Accepting this offer matches your request, declines other pending offers, and shares contact details between you and the selected donor."
        confirmLabel="Accept & share contact"
        loading={actionLoading}
        onConfirm={handleConfirmAccept}
        onClose={() => setAcceptTarget(null)}
      >
        {acceptTarget && (
          <div className="rounded-xl border border-[var(--bf-border)] bg-[var(--bf-app-bg)] p-4 text-[14px] space-y-1">
            <p className="font-semibold text-[var(--bf-ink)]">
              {formatBloodType(acceptTarget.offer.donorBloodType)} donor ·{" "}
              {acceptTarget.offer.donorCity}, {acceptTarget.offer.donorState}
            </p>
            <p className="text-[13px] text-[var(--bf-ink-muted)]">
              For {acceptTarget.request.hospitalName} (
              {formatRequestCode(acceptTarget.request.id)})
            </p>
          </div>
        )}
      </ConfirmDialog>

      {/* Cancel Request Confirmation */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this blood request?"
        description="This closes the request so it can no longer receive or accept offers."
        confirmLabel="Cancel request"
        confirmVariant="danger"
        loading={actionLoading}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />

      {/* Fulfill Request Confirmation */}
      <ConfirmDialog
        open={Boolean(fulfillTarget)}
        title="Mark request as fulfilled?"
        description="Use this once the needed blood units have been arranged."
        confirmLabel="Mark fulfilled"
        loading={actionLoading}
        onConfirm={handleConfirmFulfill}
        onClose={() => setFulfillTarget(null)}
      />
    </div>
  )
}
