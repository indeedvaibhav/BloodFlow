import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Mail, Phone, Search, User } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog } from "../../components/confirm-dialog"
import { EmptyState, ErrorBanner, LoadingCards } from "../../components/states"
import {
  OfferStatusBadge,
  RequestStatusBadge,
} from "../../components/status-badge"
import { ApiError } from "../../lib/api/client"
import {
  cancelMyDonationOffer,
  getMyDonationOffers,
} from "../../lib/api/endpoints"
import type { MyDonationOffer } from "../../lib/api/types"
import {
  formatBloodType,
  formatDate,
  formatRequestCode,
} from "../../lib/blood"

export function MyOffersPage() {
  const [offers, setOffers] = useState<MyDonationOffer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [withdrawTarget, setWithdrawTarget] = useState<MyDonationOffer | null>(null)
  const [withdrawing, setWithdrawing] = useState(false)

  const loadOffers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getMyDonationOffers()
      setOffers(data)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load your donation offers.",
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOffers()
  }, [loadOffers])

  const handleConfirmWithdraw = async () => {
    if (!withdrawTarget || withdrawing) return
    setWithdrawing(true)
    try {
      await cancelMyDonationOffer(withdrawTarget.offerId)
      toast.success("Offer withdrawn.")
      setWithdrawTarget(null)
      await loadOffers()
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Unable to withdraw this offer right now.",
      )
      setWithdrawTarget(null)
    } finally {
      setWithdrawing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[var(--bf-ink)] sm:text-[32px]">
            My donation offers
          </h1>
          <p className="mt-1 text-[15px] text-[var(--bf-ink-muted)]">
            Track pending, accepted, declined, and cancelled offers.
          </p>
        </div>

        <Link to="/app/requests/browse" className="bf-btn-primary">
          <Search size={16} />
          <span>Browse requests</span>
        </Link>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadOffers} />}

      {loading ? (
        <LoadingCards count={3} />
      ) : offers.length === 0 ? (
        <EmptyState
          title="No donation offers yet"
          description="Browse open requests nearby to send your first donation offer."
          action={
            <Link to="/app/requests/browse" className="bf-btn-primary">
              Browse requests
            </Link>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {offers.map((offer) => {
            const isAccepted = offer.offerStatus === "ACCEPTED"
            const canWithdraw =
              offer.offerStatus === "PENDING" && offer.requestStatus === "OPEN"

            return (
              <article
                key={offer.offerId}
                className={`bf-card p-5 ${
                  isAccepted ? "border-[var(--bf-success-border)]" : ""
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <OfferStatusBadge status={offer.offerStatus} />
                      <RequestStatusBadge status={offer.requestStatus} />
                      <span className="text-[12px] font-medium text-[var(--bf-ink-subtle)]">
                        {formatRequestCode(offer.requestId)} ·{" "}
                        {formatBloodType(offer.bloodType)}
                      </span>
                    </div>

                    <h2 className="mt-2.5 text-[17px] font-semibold text-[var(--bf-ink)]">
                      {offer.hospitalName} · {offer.city}, {offer.state}
                    </h2>

                    <p className="mt-1 text-[13px] text-[var(--bf-ink-muted)]">
                      Offered {formatDate(offer.offeredAt)}
                      {offer.offerStatus === "PENDING"
                        ? " · Contact shared once accepted"
                        : offer.offerStatus === "DECLINED"
                          ? " · Not selected for this request"
                          : offer.offerStatus === "CANCELLED"
                            ? " · Withdrawn"
                            : ""}
                    </p>
                  </div>

                  {canWithdraw && (
                    <button
                      type="button"
                      className="bf-btn-secondary !min-h-[36px] !px-3.5 !text-[13px]"
                      onClick={() => setWithdrawTarget(offer)}
                    >
                      Withdraw offer
                    </button>
                  )}
                </div>

                {isAccepted && (
                  <div className="mt-4 grid gap-3 rounded-xl bg-[var(--bf-success-bg)]/75 px-4 py-3 text-[#004431] sm:grid-cols-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#005C43]">
                        Requester contact details
                      </p>
                      <p className="mt-0.5 flex items-center gap-2 text-[14px] font-semibold">
                        <User size={14} />
                        <span>{offer.requesterName ?? "Authorized requester"}</span>
                      </p>
                    </div>
                    {offer.requesterPhone && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#005C43]">
                          Phone
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[14px] font-semibold">
                          <Phone size={14} />
                          <span>{offer.requesterPhone}</span>
                        </p>
                      </div>
                    )}
                    {offer.requesterEmail && (
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#005C43]">
                          Email
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[14px] font-semibold">
                          <Mail size={14} className="shrink-0" />
                          <span className="truncate">{offer.requesterEmail}</span>
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        title="Withdraw this offer?"
        description="Your pending offer will be cancelled. You can offer again later while the request remains open."
        confirmLabel="Withdraw offer"
        confirmVariant="danger"
        loading={withdrawing}
        onConfirm={handleConfirmWithdraw}
        onClose={() => setWithdrawTarget(null)}
      />
    </div>
  )
}
