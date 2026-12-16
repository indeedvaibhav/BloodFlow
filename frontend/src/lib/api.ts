const API_ROOT = "/api/v1"

export type LoginResponse = {
  id: number
  name: string
  email: string
  phone: string | null
  createdAt: string
  accessToken: string
  expiresIn: number
}
export type CurrentUser = Omit<LoginResponse, "accessToken" | "expiresIn">

export type BloodType =
  | "O_NEGATIVE"
  | "O_POSITIVE"
  | "A_NEGATIVE"
  | "A_POSITIVE"
  | "B_NEGATIVE"
  | "B_POSITIVE"
  | "AB_NEGATIVE"
  | "AB_POSITIVE"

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

export type DonorSearchPage = {
  content: DonorProfile[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type RequestUrgency = "NORMAL" | "URGENT"

export type BloodRequestStatus =
  | "OPEN"
  | "MATCHED"
  | "CANCELLED"
  | "FULFILLED"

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

export type BloodRequestPage = {
  content: BloodRequest[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type CreateBloodRequestInput = {
  bloodType: BloodType
  unitsNeeded: number
  hospitalName: string
  city: string
  state: string
  urgency: RequestUrgency
  neededBy?: string | null
}

export type DonationOfferStatus =
  | "PENDING"
  | "ACCEPTED"
  | "DECLINED"
  | "CANCELLED"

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

type ApiError = {
  message?: string
  error?: string
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = sessionStorage.getItem("bloodflow.accessToken")

  const response = await fetch(`${API_ROOT}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const body = await response.json().catch(() => null)

  if (!response.ok) {
    const errorBody = body as ApiError | null
    throw new Error(
      errorBody?.message ?? `Request failed (${response.status})`,
    )
  }

  return body as T
}

export async function login(email: string, password: string) {
  // Don't send an expired saved token with the login request.
  sessionStorage.removeItem("bloodflow.accessToken")

  const result = await apiRequest<LoginResponse>("/identity/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  })

  sessionStorage.setItem("bloodflow.accessToken", result.accessToken)
  return result
}
export async function getCurrentUser(): Promise<CurrentUser> {
  return apiRequest<CurrentUser>("/identity/me")
}

export async function searchDonors(
  bloodType: BloodType,
  city: string,
  state: string,
  page = 0,
  size = 12,
): Promise<DonorSearchPage> {
  const params = new URLSearchParams({
    bloodType,
    city,
    state,
    page: String(page),
    size: String(size),
  })

  return apiRequest<DonorSearchPage>(`/donors/search?${params.toString()}`)
}

export async function createBloodRequest(
  request: CreateBloodRequestInput,
): Promise<BloodRequest> {
  return apiRequest<BloodRequest>("/requests", {
    method: "POST",
    body: JSON.stringify(request),
  })
}

export async function getMyBloodRequests(): Promise<BloodRequest[]> {
  return apiRequest<BloodRequest[]>("/requests/mine")
}

export async function cancelBloodRequest(
  requestId: number,
): Promise<BloodRequest> {
  return apiRequest<BloodRequest>(`/requests/${requestId}/cancel`, {
    method: "PATCH",
  })
}

export async function searchOpenBloodRequests(
  bloodType: BloodType,
  city: string,
  state: string,
  page = 0,
  size = 12,
): Promise<BloodRequestPage> {
  const params = new URLSearchParams({
    bloodType,
    city,
    state,
    page: String(page),
    size: String(size),
  })

  return apiRequest<BloodRequestPage>(
    `/requests/search?${params.toString()}`,
  )
}

export async function createDonationOffer(
  requestId: number,
): Promise<DonationOffer> {
  return apiRequest<DonationOffer>(`/requests/${requestId}/offers`, {
    method: "POST",
  })
}

export async function getOffersForRequest(
  requestId: number,
): Promise<DonationOffer[]> {
  return apiRequest<DonationOffer[]>(`/requests/${requestId}/offers`)
}

export async function acceptDonationOffer(
  requestId: number,
  offerId: number,
): Promise<DonationOffer> {
  return apiRequest<DonationOffer>(
    `/requests/${requestId}/offers/${offerId}/accept`,
    { method: "PATCH" },
  )
}

export async function getMyDonationOffers(): Promise<MyDonationOffer[]> {
  return apiRequest<MyDonationOffer[]>("/donors/offers/mine")
}

export async function cancelMyDonationOffer(
  offerId: number,
): Promise<MyDonationOffer> {
  return apiRequest<MyDonationOffer>(`/donors/offers/${offerId}/cancel`, {
    method: "PATCH",
  })

}
export type UpdateDonorProfileInput = {
  bloodType: BloodType
  city: string
  state: string
  available: boolean
}

export async function getMyDonorProfile(): Promise<DonorProfile> {
  return apiRequest<DonorProfile>("/donors/profile")
}

export async function updateDonorProfile(
  profile: UpdateDonorProfileInput,
): Promise<DonorProfile> {
  return apiRequest<DonorProfile>("/donors/profile", {
    method: "PUT",
    body: JSON.stringify(profile),
  })
}

export async function updateLastDonationDate(
  lastDonationDate: string,
): Promise<DonorProfile> {
  return apiRequest<DonorProfile>("/donors/profile/last-donation", {
    method: "PUT",
    body: JSON.stringify({ lastDonationDate }),
  })
}

export function logout(): void {
  sessionStorage.removeItem("bloodflow.accessToken")
}
