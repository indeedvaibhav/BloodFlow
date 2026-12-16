import { useRef, useState, type FormEvent } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ArrowRight, ClipboardList, LoaderCircle, X } from "lucide-react"

import {
  createDonationOffer,
  getCurrentUser,
  searchOpenBloodRequests,
  type BloodRequest,
  type BloodType,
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

type OpenRequestsDialogProps = {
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

export function OpenRequestsDialog({ open, onClose }: OpenRequestsDialogProps) {
  const [bloodType, setBloodType] = useState<BloodType>("O_POSITIVE")
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [requests, setRequests] = useState<BloodRequest[]>([])
  const [sentOfferIds, setSentOfferIds] = useState<Set<number>>(new Set())
  const [ownRequestsHidden, setOwnRequestsHidden] = useState(0)
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [pageNumber, setPageNumber] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [hasSearched, setHasSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [offeringId, setOfferingId] = useState<number | null>(null)
  const [error, setError] = useState("")
  const dialogRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (!open) return

      gsap.fromTo(
        ".open-requests-card",
        { y: 22, scale: 0.97, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.38, ease: "power3.out" },
      )
    },
    { scope: dialogRef, dependencies: [open] },
  )

  if (!open) return null

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setHasSearched(true)
    setOwnRequestsHidden(0)
    setCurrentUserId(null)
    setPageNumber(0)
    setTotalPages(0)
    setRequests([])
    setSentOfferIds(new Set())

    if (!sessionStorage.getItem("bloodflow.accessToken")) {
      setError("Log in first to browse blood requests.")
      return
    }

    setLoading(true)

    try {
      const currentUser = await getCurrentUser()
      const page = await searchOpenBloodRequests(
        bloodType,
        city.trim(),
        state.trim(),
        0,
      )

      const otherUsersRequests = page.content.filter(
        (request) => request.requesterId !== currentUser.id,
      )

      setCurrentUserId(currentUser.id)
      setRequests(otherUsersRequests)
      setOwnRequestsHidden(page.content.length - otherUsersRequests.length)
      setPageNumber(page.number)
      setTotalPages(page.totalPages)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load requests. Please try again.",
      )
    } finally {
      setLoading(false)
    }
  }

  async function loadMoreRequests() {
    if (
      currentUserId === null ||
      loading ||
      loadingMore ||
      pageNumber + 1 >= totalPages
    ) {
      return
    }

    setError("")
    setLoadingMore(true)

    try {
      const page = await searchOpenBloodRequests(
        bloodType,
        city.trim(),
        state.trim(),
        pageNumber + 1,
      )

      const otherUsersRequests = page.content.filter(
        (request) => request.requesterId !== currentUserId,
      )

      setRequests((current) => [...current, ...otherUsersRequests])
      setOwnRequestsHidden(
        (current) =>
          current + page.content.length - otherUsersRequests.length,
      )
      setPageNumber(page.number)
      setTotalPages(page.totalPages)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load more requests.",
      )
    } finally {
      setLoadingMore(false)
    }
  }

  async function handleOffer(request: BloodRequest) {
    setError("")
    setOfferingId(request.id)

    try {
      await createDonationOffer(request.id)
      setSentOfferIds((current) => new Set(current).add(request.id))
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not send your offer. Please try again.",
      )
    } finally {
      setOfferingId(null)
    }
  }

  function closeDialog() {
    if (loading || loadingMore || offeringId !== null) return
    onClose()
  }

  const hasMorePages = pageNumber + 1 < totalPages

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
        aria-labelledby="open-requests-title"
        className="open-requests-card my-auto w-full max-w-2xl rounded-[28px] border-0 shadow-2xl"
      >
        <CardHeader className="relative">
          <button
            type="button"
            onClick={closeDialog}
            disabled={loading || loadingMore || offeringId !== null}
            aria-label="Close request browser"
            className="absolute right-5 top-5 rounded-full p-2 text-[#827c76] transition hover:bg-black/5 hover:text-black disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff1ef] text-[#f04438]">
            <ClipboardList size={22} />
          </span>
          <CardTitle
            id="open-requests-title"
            className="text-2xl tracking-[-0.05em]"
          >
            Help someone nearby
          </CardTitle>
          <CardDescription>
            Find an open blood request and offer to donate.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSearch} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="open-request-blood-type">Blood type needed</Label>
              <select
                id="open-request-blood-type"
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
              <Label htmlFor="open-request-city">City</Label>
              <Input
                id="open-request-city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="e.g. Kanpur"
                className="h-12 rounded-xl"
                required
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="open-request-state">State</Label>
              <Input
                id="open-request-state"
                value={state}
                onChange={(event) => setState(event.target.value)}
                placeholder="e.g. Uttar Pradesh"
                className="h-12 rounded-xl"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={loading || loadingMore}
              className="h-12 rounded-xl bg-[#f04438] text-white hover:bg-[#d9362b] sm:col-span-2"
            >
              {loading ? (
                <>
                  <LoaderCircle className="mr-2 size-4 animate-spin" />
                  Searching…
                </>
              ) : (
                <>
                  Search open requests
                  <ArrowRight className="ml-2 size-4" />
                </>
              )}
            </Button>
          </form>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-[#fff1ef] px-3 py-2 text-sm text-[#b93229]"
            >
              {error}
            </p>
          )}

          {hasSearched && !loading && !error && requests.length === 0 && (
            <p className="mt-5 rounded-2xl border border-dashed border-black/15 px-4 py-8 text-center text-sm text-[#827c76]">
              {ownRequestsHidden > 0
                ? "Only your own requests matched these filters. They’re hidden from donation offers."
                : "No open requests match those filters right now."}
            </p>
          )}

          {requests.length > 0 && (
            <div className="mt-5 max-h-[45vh] space-y-3 overflow-y-auto pr-1">
              <p className="text-sm font-medium">
                {requests.length} open request
                {requests.length === 1 ? "" : "s"}
              </p>

              {ownRequestsHidden > 0 && (
                <p className="text-xs text-[#827c76]">
                  Your own matching requests are hidden.
                </p>
              )}

              {requests.map((request) => {
                const offerSent = sentOfferIds.has(request.id)
                const offering = offeringId === request.id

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

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          request.urgency === "URGENT"
                            ? "bg-[#fff1ef] text-[#b93229]"
                            : "bg-white text-[#716c66]"
                        }`}
                      >
                        {request.urgency}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-3">
                      <p className="text-xs text-[#827c76]">
                        {request.neededBy
                          ? `Needed by ${request.neededBy}`
                          : `Posted ${new Date(request.createdAt).toLocaleDateString()}`}
                      </p>

                      <Button
                        type="button"
                        disabled={offerSent || offering || offeringId !== null}
                        onClick={() => void handleOffer(request)}
                        className="h-9 rounded-full bg-[#f04438] px-4 text-xs text-white hover:bg-[#d9362b] disabled:opacity-60"
                      >
                        {offering ? (
                          <>
                            <LoaderCircle className="mr-2 size-3 animate-spin" />
                            Sending…
                          </>
                        ) : offerSent ? (
                          "Offer sent"
                        ) : (
                          "Offer to donate"
                        )}
                      </Button>
                    </div>
                  </article>
                )
              })}

              {hasMorePages && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={loadingMore}
                  onClick={() => void loadMoreRequests()}
                  className="w-full rounded-xl"
                >
                  {loadingMore ? (
                    <>
                      <LoaderCircle className="mr-2 size-4 animate-spin" />
                      Loading more…
                    </>
                  ) : (
                    "Load more requests"
                  )}
                </Button>
              )}
            </div>
          )}

          {requests.length === 0 &&
            hasSearched &&
            !loading &&
            !error &&
            hasMorePages && (
              <Button
                type="button"
                variant="outline"
                disabled={loadingMore}
                onClick={() => void loadMoreRequests()}
                className="mt-3 w-full rounded-xl"
              >
                {loadingMore ? (
                  <>
                    <LoaderCircle className="mr-2 size-4 animate-spin" />
                    Loading more…
                  </>
                ) : (
                  "Load more requests"
                )}
              </Button>
            )}
        </CardContent>
      </Card>
    </div>
  )
}