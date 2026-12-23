import type {
  BloodRequestStatus,
  BloodType,
  DonationOfferStatus,
  RequestUrgency,
} from "./api/types"

export const BLOOD_TYPES: { value: BloodType; label: string }[] = [
  { value: "O_NEGATIVE", label: "O−" },
  { value: "O_POSITIVE", label: "O+" },
  { value: "A_NEGATIVE", label: "A−" },
  { value: "A_POSITIVE", label: "A+" },
  { value: "B_NEGATIVE", label: "B−" },
  { value: "B_POSITIVE", label: "B+" },
  { value: "AB_NEGATIVE", label: "AB−" },
  { value: "AB_POSITIVE", label: "AB+" },
]

const BLOOD_TYPE_MAP = Object.fromEntries(
  BLOOD_TYPES.map((item) => [item.value, item.label]),
) as Record<BloodType, string>

export function formatBloodType(type: BloodType): string {
  return BLOOD_TYPE_MAP[type] ?? type
}

export function formatUrgency(urgency: RequestUrgency): string {
  return urgency === "URGENT" ? "Urgent" : "Normal"
}

export function formatRequestStatus(status: BloodRequestStatus): string {
  switch (status) {
    case "OPEN":
      return "Open"
    case "MATCHED":
      return "Matched"
    case "FULFILLED":
      return "Fulfilled"
    case "CANCELLED":
      return "Cancelled"
  }
}

export function formatOfferStatus(status: DonationOfferStatus): string {
  switch (status) {
    case "PENDING":
      return "Pending"
    case "ACCEPTED":
      return "Accepted"
    case "DECLINED":
      return "Declined"
    case "CANCELLED":
      return "Cancelled"
  }
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "Not specified"
  const date = value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date)
}

export function formatRequestCode(id: number): string {
  return `BF-${String(id).padStart(4, "0")}`
}

export function formatUnits(units: number): string {
  return `${units} ${units === 1 ? "unit" : "units"}`
}
