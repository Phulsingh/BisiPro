import { apiService, type ApiResponse, type PagedResponse } from "@/config/apiService"
import type { KycStatus } from "@/enums/enum"

/** The signed-in user's own KYC state, from GET /api/Kyc/me. */
export type MyKyc = {
  /** Null until an image has been uploaded. */
  documentId: string | null
  kycStatus: KycStatus
  submittedAt: string | null
  reviewedAt: string | null
  rejectionReason: string | null
}

/** A submitted KYC document as the Admin sees it. */
export type KycRequest = {
  id: string
  userId: string
  fullName: string
  email: string
  phoneNumber: string
  kycStatus: KycStatus
  submittedAt: string
  reviewedAt: string | null
  rejectionReason: string | null
}

export type KycQueryParams = {
  search?: string
  status?: number
  pageNumber?: number
  pageSize?: number
}

export const kycService = {
  getMyKyc() {
    return apiService.get<ApiResponse<MyKyc>>("Kyc/me")
  },

  /** Uploads the user's image. Axios sets the multipart header for FormData. */
  uploadKyc(file: File) {
    const body = new FormData()
    body.append("file", file)

    return apiService.post<ApiResponse<boolean>, FormData>("Kyc", body)
  },

  /** Admin only. */
  getAllKyc({ search, status, pageNumber, pageSize }: KycQueryParams = {}) {
    return apiService.get<ApiResponse<PagedResponse<KycRequest>>>("Kyc", {
      params: {
        Search: search,
        Status: status,
        PageNumber: pageNumber,
        PageSize: pageSize,
      },
    })
  },

  /**
   * Downloads the image as data. An <img src> pointing at the API would not
   * work, because the browser does not send the access token with it.
   */
  getKycImage(documentId: string, signal?: AbortSignal) {
    return apiService.get<Blob>(`Kyc/${documentId}/image`, { responseType: "blob", signal })
  },

  /** Admin only. */
  approveKyc(documentId: string) {
    return apiService.post<ApiResponse<boolean>, null>(`Kyc/${documentId}/approve`, null)
  },

  /** Admin only. */
  rejectKyc(documentId: string, rejectionReason: string) {
    return apiService.post<ApiResponse<boolean>, { rejectionReason: string }>(`Kyc/${documentId}/reject`, { rejectionReason })
  },
}
