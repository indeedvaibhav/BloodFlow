import { apiRequest, setAccessToken } from "./client"
import type {
  BloodRequest,
  BloodRequestPage,
  BloodType,
  CreateBloodRequestInput,
  CreateDonorProfileInput,
  CurrentUser,
  DonationOffer,
  DonorProfile,
  DonorSearchPage,
  LoginResponse,
  MyDonationOffer,
  RegisterInput,
  UpdateDonorProfileInput,
  UpdateProfileInput,
} from "./types"

export async function registerUser(input: RegisterInput): Promise<CurrentUser> {
  return apiRequest<CurrentUser>("/identity/register", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({
      name: input.name.trim(),
      email: input.email.trim(),
      password: input.password,
      phone: input.phone?.trim() || null,
    }),
  })
}

export async function loginUser(
  email: string,
  password: string,
): Promise<LoginResponse> {
  setAccessToken(null)
  const result = await apiRequest<LoginResponse>("/identity/login", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({ email: email.trim(), password }),
  })
  setAccessToken(result.accessToken)
  return result
}

export async function getCurrentUser(suppressUnauthorizedEvent = false): Promise<CurrentUser> {
  return apiRequest<CurrentUser>("/identity/me", { suppressUnauthorizedEvent })
}

export async function updateCurrentUser(input: UpdateProfileInput): Promise<CurrentUser> {
  return apiRequest<CurrentUser>("/identity/me", {
    method: "PUT",
    body: JSON.stringify({
      name: input.name.trim(),
      phone: input.phone?.trim() || null,
    }),
  })
}

export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/identity/forgot-password", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({ email: email.trim() }),
  })
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/identity/reset-password", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({ token: token.trim(), newPassword }),
  })
}

export async function getMyDonorProfile(): Promise<DonorProfile | null> {
  try {
    return await apiRequest<DonorProfile>("/donors/profile")
  } catch (err) {
    if (err instanceof Error && "status" in err && (err as { status: number }).status === 404) {
      return null
    }
    throw err
  }
}

export async function createDonorProfile(
  input: CreateDonorProfileInput,
): Promise<DonorProfile> {
  return apiRequest<DonorProfile>("/donors/profile", {
    method: "POST",
    body: JSON.stringify({
      bloodType: input.bloodType,
      city: input.city.trim(),
      state: input.state.trim(),
    }),
  })
}

export async function updateDonorProfile(
  input: UpdateDonorProfileInput,
): Promise<DonorProfile> {
  return apiRequest<DonorProfile>("/donors/profile", {
    method: "PUT",
    body: JSON.stringify({
      bloodType: input.bloodType,
      city: input.city.trim(),
      state: input.state.trim(),
      available: input.available,
    }),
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

export async function searchDonors(
  bloodType: BloodType,
  city: string,
  state: string,
  page = 0,
  size = 12,
): Promise<DonorSearchPage> {
  const params = new URLSearchParams({
    bloodType,
    city: city.trim(),
    state: state.trim(),
    page: String(page),
    size: String(size),
  })
  return apiRequest<DonorSearchPage>(`/donors/search?${params.toString()}`)
}

export async function createBloodRequest(
  input: CreateBloodRequestInput,
): Promise<BloodRequest> {
  return apiRequest<BloodRequest>("/requests", {
    method: "POST",
    body: JSON.stringify({
      ...input,
      hospitalName: input.hospitalName.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      neededBy: input.neededBy || null,
    }),
  })
}

export async function getMyBloodRequests(): Promise<BloodRequest[]> {
  return apiRequest<BloodRequest[]>("/requests/mine")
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
    city: city.trim(),
    state: state.trim(),
    page: String(page),
    size: String(size),
  })
  return apiRequest<BloodRequestPage>(`/requests/search?${params.toString()}`)
}

export async function cancelBloodRequest(requestId: number): Promise<BloodRequest> {
  return apiRequest<BloodRequest>(`/requests/${requestId}/cancel`, {
    method: "PATCH",
  })
}

export async function fulfillBloodRequest(requestId: number): Promise<BloodRequest> {
  return apiRequest<BloodRequest>(`/requests/${requestId}/fulfill`, {
    method: "PATCH",
  })
}

export async function createDonationOffer(requestId: number): Promise<DonationOffer> {
  return apiRequest<DonationOffer>(`/requests/${requestId}/offers`, {
    method: "POST",
  })
}

export async function getOffersForRequest(requestId: number): Promise<DonationOffer[]> {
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

export async function cancelMyDonationOffer(offerId: number): Promise<MyDonationOffer> {
  return apiRequest<MyDonationOffer>(`/donors/offers/${offerId}/cancel`, {
    method: "PATCH",
  })
}

export function logoutUser(): void {
  setAccessToken(null)
}
