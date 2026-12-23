import type {
  BloodRequestStatus,
  BloodType,
  DonationOfferStatus,
  RequestUrgency,
} from "../lib/api/types"
import {
  formatBloodType,
  formatOfferStatus,
  formatRequestStatus,
  formatUrgency,
} from "../lib/blood"

export function BloodGroupBadge({
  bloodType,
  size = "md",
}: {
  bloodType: BloodType
  size?: "sm" | "md" | "lg"
}) {
  const sizeClass =
    size === "sm"
      ? "px-2 py-0.5 text-[12px] rounded-md"
      : size === "lg"
        ? "h-12 w-12 text-[17px] rounded-xl flex items-center justify-center"
        : "px-2.5 py-1 text-[13px] rounded-lg"

  return (
    <span
      className={`inline-flex items-center justify-center font-semibold tracking-tight shrink-0 ${sizeClass}`}
      style={{
        backgroundColor: "#FFDAD8",
        color: "#6B0F17",
      }}
    >
      {formatBloodType(bloodType)}
    </span>
  )
}

export function RequestStatusBadge({ status }: { status: BloodRequestStatus }) {
  const styles: Record<BloodRequestStatus, { bg: string; color: string }> = {
    OPEN: { bg: "#FFEDEB", color: "#8C1A22" },
    MATCHED: { bg: "#D9F5E9", color: "#005C43" },
    FULFILLED: { bg: "#E7EFEA", color: "#214F3D" },
    CANCELLED: { bg: "#F4EAEC", color: "#594140" },
  }
  const s = styles[status]
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap"
      style={{ backgroundColor: s.bg, color: s.color }}
    >
      {formatRequestStatus(status)}
    </span>
  )
}

export function OfferStatusBadge({ status }: { status: DonationOfferStatus }) {
  const styles: Record<DonationOfferStatus, { bg: string; color: string }> = {
    PENDING: { bg: "#FFEED9", color: "#8A4B00" },
    ACCEPTED: { bg: "#D9F5E9", color: "#005C43" },
    DECLINED: { bg: "#FFDAD6", color: "#93000A" },
    CANCELLED: { bg: "#F4EAEC", color: "#594140" },
  }
  const s = styles[status]
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap"
      style={{ backgroundColor: s.bg, color: s.color }}
    >
      {formatOfferStatus(status)}
    </span>
  )
}

export function UrgencyBadge({ urgency }: { urgency: RequestUrgency }) {
  if (urgency === "URGENT") {
    return (
      <span
        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap"
        style={{ backgroundColor: "#FFE1DF", color: "#9E1621" }}
      >
        Urgent
      </span>
    )
  }
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap"
      style={{ backgroundColor: "#F4EAEC", color: "#594140" }}
    >
      {formatUrgency(urgency)}
    </span>
  )
}

export function AvailabilityBadge({ available }: { available: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap"
      style={
        available
          ? { backgroundColor: "#D9F5E9", color: "#005C43" }
          : { backgroundColor: "#F4EAEC", color: "#594140" }
      }
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: available ? "#258466" : "#8D706F" }}
        aria-hidden="true"
      />
      {available ? "Available" : "Unavailable"}
    </span>
  )
}
