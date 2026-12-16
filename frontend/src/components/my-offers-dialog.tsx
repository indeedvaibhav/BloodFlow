import { useCallback, useEffect, useRef, useState } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { LoaderCircle, RefreshCw, X } from "lucide-react"

import {
  cancelMyDonationOffer,
  getMyDonationOffers,
  type MyDonationOffer,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type MyOffersDialogProps = {
  open: boolean
  onClose: () => void
}

export function MyOffersDialog({ open, onClose }: MyOffersDialogProps) {
  const [offers, setOffers] = useState<MyDonationOffer[]>([])
  const [loading, setLoading] = useState(false)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [error, setError] = useState("")
  const dialogRef = useRef<HTMLDivElement>(null)

  const loadOffers = useCallback(async () => {
    setLoading(true)
    setError("")

    try {
      setOffers(await getMyDonationOffers())
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not load your offers.",
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) void loadOffers()
  }, [open, loadOffers])

  useGSAP(
    () => {
      if (!open) return

      gsap.fromTo(
        ".my-offers-card",
        { y: 22, scale: 0.97, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.38, ease: "power3.out" },
      )
    },
    { scope: dialogRef, dependencies: [open] },
  )

  async function handleCancel(offerId: number) {
    setCancellingId(offerId)
    setError("")

    try {
      const updated = await cancelMyDonationOffer(offerId)
      setOffers((current) =>
        current.map((offer) =>
          offer.offerId === updated.offerId ? updated : offer,
        ),
      )
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not withdraw the offer.",
      )
    } finally {
      setCancellingId(null)
    }
  }

  function closeDialog() {
    if (cancellingId !== null) return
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
        aria-labelledby="my-offers-title"
        className="my-offers-card my-auto w-full max-w-2xl rounded-[28px] border-0 shadow-2xl"
      >
        <CardHeader className="relative">
          <button
            type="button"
            onClick={closeDialog}
            disabled={cancellingId !== null}
            aria-label="Close my offers"
            className="absolute right-5 top-5 rounded-full p-2 text-[#827c76] transition hover:bg-black/5 hover:text-black disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <CardTitle
            id="my-offers-title"
            className="text-2xl tracking-[-0.05em]"
          >
            My donation offers
          </CardTitle>
          <CardDescription>
            Track your offers. Requester contact details appear after acceptance.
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
              Loading your offers…
            </div>
          ) : offers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 px-4 py-10 text-center">
              <p className="font-medium">No donation offers yet</p>
              <p className="mt-1 text-sm text-[#827c76]">
                Offers you send will appear here.
              </p>
            </div>
          ) : (
            <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
              {offers.map((offer) => (
                <article
                  key={offer.offerId}
                  className="rounded-2xl border border-black/5 bg-[#faf8f5] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {offer.bloodType
                          .replace("_", " ")
                          .replace("POSITIVE", "+")
                          .replace("NEGATIVE", "−")}{" "}
                        · {offer.unitsNeeded} unit
                        {offer.unitsNeeded === 1 ? "" : "s"}
                      </p>
                      <p className="mt-1 text-sm text-[#716c66]">
                        {offer.hospitalName}
                      </p>
                      <p className="text-sm text-[#827c76]">
                        {offer.city}, {offer.state}
                      </p>
                    </div>

                    <span className="rounded-full bg-white px-3 py-1 text-xs font-medium">
                      {offer.offerStatus}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-3">
                    <p className="text-xs text-[#827c76]">
                      {offer.urgency} · Offered{" "}
                      {new Date(offer.offeredAt).toLocaleString()}
                    </p>

                    {offer.offerStatus === "PENDING" &&
                      offer.requestStatus === "OPEN" && (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={cancellingId !== null}
                          onClick={() => void handleCancel(offer.offerId)}
                          className="h-9 rounded-full border-[#f04438]/25 px-4 text-xs text-[#b93229] hover:bg-[#fff1ef]"
                        >
                          {cancellingId === offer.offerId ? (
                            <>
                              <LoaderCircle className="mr-2 size-3 animate-spin" />
                              Withdrawing…
                            </>
                          ) : (
                            "Withdraw offer"
                          )}
                        </Button>
                      )}
                  </div>

                  {offer.offerStatus === "ACCEPTED" && (
                    <div className="mt-3 rounded-xl border border-[#258466]/15 bg-[#e8f5ee] p-3 text-sm text-[#226b55]">
                      <p className="font-semibold">Your offer was accepted</p>
                      {offer.requesterName && (
                        <p className="mt-1">Requester: {offer.requesterName}</p>
                      )}
                      {offer.requesterPhone && (
                        <p>Phone: {offer.requesterPhone}</p>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void loadOffers()}
            disabled={loading || cancellingId !== null}
            className="mt-4 w-full rounded-xl"
          >
            <RefreshCw className="mr-2 size-4" />
            Refresh offers
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}