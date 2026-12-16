import { useCallback, useEffect, useRef, useState } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import {
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  RefreshCw,
  X,
} from "lucide-react"

import {
  acceptDonationOffer,
  cancelBloodRequest,
  getMyBloodRequests,
  getOffersForRequest,
  type BloodRequest,
  type DonationOffer,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type MyRequestsDialogProps = {
  open: boolean
  onClose: () => void
}

export function MyRequestsDialog({ open, onClose }: MyRequestsDialogProps) {
  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [offersByRequest, setOffersByRequest] = useState<
    Record<number, DonationOffer[]>
  >({})
  const [expandedRequestId, setExpandedRequestId] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingOffersId, setLoadingOffersId] = useState<number | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [acceptingOfferId, setAcceptingOfferId] = useState<number | null>(null)
  const [error, setError] = useState("")
  const dialogRef = useRef<HTMLDivElement>(null)

  const loadRequests = useCallback(async () => {
    setLoading(true)
    setError("")

    try {
      setRequests(await getMyBloodRequests())
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not load your requests.",
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) void loadRequests()
  }, [open, loadRequests])

  useGSAP(
    () => {
      if (!open) return

      gsap.fromTo(
        ".my-requests-card",
        { y: 22, scale: 0.97, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.38, ease: "power3.out" },
      )
    },
    { scope: dialogRef, dependencies: [open] },
  )

  async function toggleOffers(requestId: number) {
    setError("")

    if (expandedRequestId === requestId) {
      setExpandedRequestId(null)
      return
    }

    setExpandedRequestId(requestId)
    setLoadingOffersId(requestId)

    try {
      const offers = await getOffersForRequest(requestId)
      setOffersByRequest((current) => ({
        ...current,
        [requestId]: offers,
      }))
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not load the offers.",
      )
    } finally {
      setLoadingOffersId(null)
    }
  }

  async function handleAccept(requestId: number, offerId: number) {
    setError("")
    setAcceptingOfferId(offerId)

    try {
      const acceptedOffer = await acceptDonationOffer(requestId, offerId)

      setOffersByRequest((current) => ({
        ...current,
        [requestId]: (current[requestId] ?? []).map((offer) => {
          if (offer.id === offerId) return acceptedOffer

          return offer.status === "PENDING"
            ? { ...offer, status: "DECLINED" }
            : offer
        }),
      }))

      setRequests((current) =>
        current.map((request) =>
          request.id === requestId ? { ...request, status: "MATCHED" } : request,
        ),
      )
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not accept the offer.",
      )
    } finally {
      setAcceptingOfferId(null)
    }
  }

  async function handleCancel(requestId: number) {
    setError("")
    setCancellingId(requestId)

    try {
      const updated = await cancelBloodRequest(requestId)
      setRequests((current) =>
        current.map((request) =>
          request.id === updated.id ? updated : request,
        ),
      )
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not cancel the request.",
      )
    } finally {
      setCancellingId(null)
    }
  }

  function closeDialog() {
    if (
      cancellingId !== null ||
      acceptingOfferId !== null ||
      loadingOffersId !== null
    ) {
      return
    }

    onClose()
  }

  if (!open) return null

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
        aria-labelledby="my-requests-title"
        className="my-requests-card my-auto w-full max-w-2xl rounded-[28px] border-0 shadow-2xl"
      >
        <CardHeader className="relative">
          <button
            type="button"
            onClick={closeDialog}
            disabled={
              cancellingId !== null ||
              acceptingOfferId !== null ||
              loadingOffersId !== null
            }
            aria-label="Close my requests"
            className="absolute right-5 top-5 rounded-full p-2 text-[#827c76] transition hover:bg-black/5 hover:text-black disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <CardTitle
            id="my-requests-title"
            className="text-2xl tracking-[-0.05em]"
          >
            My blood requests
          </CardTitle>
          <CardDescription>
            Track requests, review donor offers, and accept a match.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-xl bg-[#fff1ef] px-3 py-2 text-sm text-[#b93229]"
            >
              {error}
            </p>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#716c66]">
              <LoaderCircle className="size-4 animate-spin" />
              Loading your requests…
            </div>
          ) : requests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 px-4 py-10 text-center">
              <p className="font-medium">No blood requests yet</p>
              <p className="mt-1 text-sm text-[#827c76]">
                Requests you create will show up here.
              </p>
            </div>
          ) : (
            <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
              {requests.map((request) => {
                const isExpanded = expandedRequestId === request.id
                const offers = offersByRequest[request.id] ?? []

                return (
                  <article
                    key={request.id}
                    className="rounded-2xl border border-black/5 bg-[#faf8f5] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">
                          {request.bloodType
                            .replace("_", " ")
                            .replace("POSITIVE", "+")
                            .replace("NEGATIVE", "−")}{" "}
                          · {request.unitsNeeded} unit
                          {request.unitsNeeded === 1 ? "" : "s"}
                        </p>
                        <p className="mt-1 text-sm text-[#716c66]">
                          {request.hospitalName}
                        </p>
                        <p className="text-sm text-[#827c76]">
                          {request.city}, {request.state}
                        </p>
                      </div>

                      <span className="rounded-full bg-white px-3 py-1 text-xs font-medium">
                        {request.status}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-3">
                      <p className="text-xs text-[#827c76]">
                        {request.urgency} ·{" "}
                        {new Date(request.createdAt).toLocaleString()}
                      </p>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={loadingOffersId !== null}
                          onClick={() => void toggleOffers(request.id)}
                          className="h-9 rounded-full px-4 text-xs"
                        >
                          {loadingOffersId === request.id ? (
                            <LoaderCircle className="size-3 animate-spin" />
                          ) : isExpanded ? (
                            <>
                              Hide offers
                              <ChevronUp className="ml-1 size-3" />
                            </>
                          ) : (
                            <>
                              View offers
                              <ChevronDown className="ml-1 size-3" />
                            </>
                          )}
                        </Button>

                        {request.status === "OPEN" && (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={cancellingId !== null}
                            onClick={() => void handleCancel(request.id)}
                            className="h-9 rounded-full border-[#f04438]/25 px-4 text-xs text-[#b93229] hover:bg-[#fff1ef]"
                          >
                            {cancellingId === request.id
                              ? "Cancelling…"
                              : "Cancel request"}
                          </Button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 space-y-3 border-t border-black/5 pt-3">
                        {offers.length === 0 ? (
                          <p className="rounded-xl bg-white p-3 text-sm text-[#827c76]">
                            No offers yet for this request.
                          </p>
                        ) : (
                          offers.map((offer) => (
                            <div
                              key={offer.id}
                              className="rounded-xl border border-black/5 bg-white p-3"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <p className="text-sm font-semibold">
                                    {offer.donorBloodType
                                      .replace("_", " ")
                                      .replace("POSITIVE", "+")
                                      .replace("NEGATIVE", "−")}{" "}
                                    donor
                                  </p>
                                  <p className="mt-1 text-sm text-[#716c66]">
                                    {offer.donorCity}, {offer.donorState}
                                  </p>
                                  <p className="mt-1 text-xs text-[#827c76]">
                                    Offered{" "}
                                    {new Date(offer.offeredAt).toLocaleString()}
                                  </p>
                                </div>

                                <span className="rounded-full bg-[#faf8f5] px-3 py-1 text-xs font-medium">
                                  {offer.status}
                                </span>
                              </div>

                              {offer.status === "ACCEPTED" && (
                                <div className="mt-3 rounded-xl bg-[#e8f5ee] p-3 text-sm text-[#226b55]">
                                  <p className="font-semibold">
                                    Donor contact
                                  </p>
                                  {offer.donorName && (
                                    <p className="mt-1">{offer.donorName}</p>
                                  )}
                                  {offer.donorPhone && (
                                    <p>{offer.donorPhone}</p>
                                  )}
                                </div>
                              )}

                              {offer.status === "PENDING" &&
                                request.status === "OPEN" && (
                                  <Button
                                    type="button"
                                    disabled={acceptingOfferId !== null}
                                    onClick={() =>
                                      void handleAccept(request.id, offer.id)
                                    }
                                    className="mt-3 h-9 rounded-full bg-[#f04438] px-4 text-xs text-white hover:bg-[#d9362b]"
                                  >
                                    {acceptingOfferId === offer.id ? (
                                      <>
                                        <LoaderCircle className="mr-2 size-3 animate-spin" />
                                        Accepting…
                                      </>
                                    ) : (
                                      "Accept offer"
                                    )}
                                  </Button>
                                )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void loadRequests()}
            disabled={loading || cancellingId !== null || acceptingOfferId !== null}
            className="mt-4 w-full rounded-xl"
          >
            <RefreshCw className="mr-2 size-4" />
            Refresh requests
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}