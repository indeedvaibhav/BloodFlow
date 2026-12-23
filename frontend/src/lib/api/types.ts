export type BloodType =
  | "O_NEGATIVE"
  | "O_POSITIVE"
  | "A_NEGATIVE"
  | "A_POSITIVE"
  | "B_NEGATIVE"
  | "B_POSITIVE"
  | "AB_NEGATIVE"
  | "AB_POSITIVE"

export type RequestUrgency = "NORMAL" | "URGENT"

export type BloodRequestStatus =
  | "OPEN"
  | "MATCHED"
  | "CANCELLED"
  | "FULFILLED"

export type DonationOfferStatus =
  | "PENDING"
  | "ACCEPTED"
  | "DECLINED"
  | "CANCELLED"

export type CurrentUser = {
  id: number
  name: string
  email: string
  phone: string | null
  createdAt: string
}

export type LoginResponse = CurrentUser & {
  accessToken: string
  expiresIn: number
}

export type RegisterInput = {
  name: string
  email: string
  password: string
  phone?: string | null
}

export type UpdateProfileInput = {
  name: string
  phone?: string | null
}

export type DonorProfile = {
  id: number
  bloodType: BloodType
  city: string
  state: string
  lastDonationDate: string | null
  available: boolean
  createdAt: string
  updatedAt: string
}

export type CreateDonorProfileInput = {
  bloodType: BloodType
  city: string
  state: string
}

export type UpdateDonorProfileInput = {
  bloodType: BloodType
  city: string
  state: string
  available: boolean
}

export type PageResponse<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type DonorSearchPage = PageResponse<DonorProfile>

export type BloodRequest = {
  id: number
  requesterId: number
  bloodType: BloodType
  unitsNeeded: number
  hospitalName: string
  city: string
  state: string
  urgency: RequestUrgency
  neededBy: string | null
  status: BloodRequestStatus
  createdAt: string
  updatedAt: string
}

export type BloodRequestPage = PageResponse<BloodRequest>

export type CreateBloodRequestInput = {
  bloodType: BloodType
  unitsNeeded: number
  hospitalName: string
  city: string
  state: string
  urgency: RequestUrgency
  neededBy?: string | null
}

export type DonationOffer = {
  id: number
  donorUserId: number | null
  donorName: string | null
  donorPhone: string | null
  donorBloodType: BloodType
  donorCity: string
  donorState: string
  status: DonationOfferStatus
  offeredAt: string
}

export type MyDonationOffer = {
  offerId: number
  requestId: number
  requesterName: string | null
  requesterPhone: string | null
  requesterEmail: string | null
  bloodType: BloodType
  unitsNeeded: number
  hospitalName: string
  city: string
  state: string
  urgency: RequestUrgency
  neededBy: string | null
  offerStatus: DonationOfferStatus
  requestStatus: BloodRequestStatus
  offeredAt: string
}
