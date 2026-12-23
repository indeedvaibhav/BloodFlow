import { useState } from "react"
import { Link } from "react-router-dom"
import { Plus, Search, ShieldCheck } from "lucide-react"
import { EmptyState, ErrorBanner, LoadingCards } from "../../components/states"
import { AvailabilityBadge, BloodGroupBadge } from "../../components/status-badge"
import { ApiError } from "../../lib/api/client"
import { searchDonors } from "../../lib/api/endpoints"
import type { BloodType, DonorProfile } from "../../lib/api/types"
import { BLOOD_TYPES, formatBloodType } from "../../lib/blood"

const PAGE_SIZE = 12

export function FindDonorsPage() {
  const [bloodType, setBloodType] = useState<BloodType>("O_POSITIVE")
  const [city, setCity] = useState("")
  const [stateCode, setStateCode] = useState("")

  const [donors, setDonors] = useState<DonorProfile[]>([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [hasSearched, setHasSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeQuery, setActiveQuery] = useState<{
    bloodType: BloodType
    city: string
    state: string
  } | null>(null)

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!city.trim() || !stateCode.trim()) {
      setError("Enter both a city and state to search available donors.")
      return
    }

    const query = {
      bloodType,
      city: city.trim(),
      state: stateCode.trim(),
    }

    setLoading(true)
    setHasSearched(true)
    try {
      const result = await searchDonors(query.bloodType, query.city, query.state, 0, PAGE_SIZE)
      setDonors(result.content)
      setPage(result.number)
      setTotalPages(result.totalPages)
      setTotalElements(result.totalElements)
      setActiveQuery(query)
    } catch (err) {
      setDonors([])
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to search donors right now. Please try again.",
      )
    } finally {
      setLoading(false)
    }
  }

  const handleLoadMore = async () => {
    if (!activeQuery || loadingMore || page + 1 >= totalPages) return
    setLoadingMore(true)
    setError(null)
    try {
      const nextPage = page + 1
      const result = await searchDonors(
        activeQuery.bloodType,
        activeQuery.city,
        activeQuery.state,
        nextPage,
        PAGE_SIZE,
      )
      setDonors((prev) => [...prev, ...result.content])
      setPage(result.number)
      setTotalPages(result.totalPages)
      setTotalElements(result.totalElements)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load more donors right now.",
      )
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[var(--bf-ink)] sm:text-[32px]">
            Find compatible donors
          </h1>
          <p className="mt-1 text-[15px] text-[var(--bf-ink-muted)]">
            Search anonymous donor availability by recipient blood group and
            location. Names and phone numbers remain private.
          </p>
        </div>

        <Link to="/app/requests/new" className="bf-btn-primary">
          <Plus size={16} />
          <span>Create request</span>
        </Link>
      </div>

      {/* Filter bar matching find_donors */}
      <form
        onSubmit={handleSearch}
        className="bf-card grid gap-3.5 p-5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
      >
        <div className="lg:col-span-3">
          <label htmlFor="find-blood-type" className="mb-1.5 block text-[13px] font-medium">
            Recipient blood group
          </label>
          <select
            id="find-blood-type"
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
          <label htmlFor="find-city" className="mb-1.5 block text-[13px] font-medium">
            City
          </label>
          <input
            id="find-city"
            type="text"
            className="bf-input"
            placeholder="e.g. Pune"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
          />
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="find-state" className="mb-1.5 block text-[13px] font-medium">
            State
          </label>
          <input
            id="find-state"
            type="text"
            className="bf-input"
            placeholder="e.g. Maharashtra"
            value={stateCode}
            onChange={(e) => setStateCode(e.target.value)}
            required
          />
        </div>

        <div className="lg:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="bf-btn-primary w-full min-h-[44px]"
          >
            <Search size={16} />
            <span>{loading ? "Searching…" : "Search donors"}</span>
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--bf-ink-muted)]">
        <p className="inline-flex items-center gap-2">
          <ShieldCheck size={16} className="shrink-0 text-[var(--bf-success)]" />
          <span>
            Donor identities stay private until a donation offer is accepted.
            Blood group filtering does not replace clinical cross-matching.
          </span>
        </p>
        {hasSearched && !loading && activeQuery && (
          <span className="font-medium text-[var(--bf-ink)]">
            {totalElements} {totalElements === 1 ? "donor" : "donors"} found
          </span>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <LoadingCards count={3} />
      ) : !hasSearched ? (
        <EmptyState
          title="Search by blood group, city, and state"
          description="Enter a recipient blood group and location above to view available donors matching ABO/Rh pre-filtering."
          icon={<Search size={20} />}
        />
      ) : donors.length === 0 && !error ? (
        <EmptyState
          title="No matching donors available"
          description={
            activeQuery
              ? `No available donors matching ${formatBloodType(activeQuery.bloodType)} were found in ${activeQuery.city}, ${activeQuery.state}. You can publish a blood request so donors can respond when available.`
              : "No donors matched your search."
          }
          action={
            <Link to="/app/requests/new" className="bf-btn-primary">
              Create a blood request
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {donors.map((donor) => (
              <article key={donor.id} className="bf-card p-5">
                <div className="flex items-center justify-between gap-3">
                  <BloodGroupBadge bloodType={donor.bloodType} />
                  <AvailabilityBadge available={donor.available} />
                </div>
                <h2 className="mt-4 text-[17px] font-semibold text-[var(--bf-ink)]">
                  Donor #{donor.id}
                </h2>
                <p className="mt-1 text-[14px] text-[var(--bf-ink-muted)]">
                  {donor.city}, {donor.state}
                </p>
                <p className="mt-4 border-t border-[var(--bf-border)] pt-3 text-[12px] text-[var(--bf-ink-subtle)]">
                  Identity &amp; phone kept private
                </p>
              </article>
            ))}
          </div>

          {page + 1 < totalPages && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                className="bf-btn-secondary"
                disabled={loadingMore}
                onClick={handleLoadMore}
              >
                {loadingMore ? "Loading…" : "Load more donors"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
