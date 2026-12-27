import { apiService, type ApiResponse, type PagedResponse } from "@/config/apiService"
import type { JoinRequestStatus, KycStatus } from "@/enums/enum"

/** A request made by a user to join a savings group. */
export type JoinRequest = {
  id: string
  groupId: string
  groupName: string
  userId: string
  fullName: string
  email: string
  phoneNumber: string
  kycStatus: KycStatus
  isUserActive: boolean
  joinRequestStatus: JoinRequestStatus
  requestedAt: string
  reviewedAt: string | null
  reviewedBy: string | null
  rejectionReason: string | null
}

export type JoinRequestQueryParams = {
  search?: string
  groupId?: string
  status?: number
  pageNumber?: number
  pageSize?: number
}

export type JoinRequestListResponse = ApiResponse<PagedResponse<JoinRequest>>
export type JoinRequestActionResponse = ApiResponse<boolean>

export type RejectJoinRequestRequest = {
  rejectionReason: string
}

export const joinGroupService = {
  /**
   * Gets requests from GET /api/JoinRequests. Query-key casing mirrors the API
   * contract so this also produces URLs such as ?PageNumber=1&Status=2.
   */
  getAllJoinRequests(params: JoinRequestQueryParams = {}) {
    const { search, groupId, status, pageNumber, pageSize } = params

    return apiService.get<JoinRequestListResponse>("JoinRequests", {
      params: {
        Search: search,
        GroupId: groupId,
        Status: status,
        PageNumber: pageNumber,
        PageSize: pageSize,
      },
    })
  },

  /** Approves a pending request: POST /api/JoinRequests/{requestId}/approve. */
  approveJoinRequest(requestId: string) {
    return apiService.post<JoinRequestActionResponse, null>(`JoinRequests/${requestId}/approve`, null)
  },

  /** Rejects a pending request: POST /api/JoinRequests/{requestId}/reject. */
  rejectJoinRequest(requestId: string, body: RejectJoinRequestRequest) {
    return apiService.post<JoinRequestActionResponse, RejectJoinRequestRequest>(`JoinRequests/${requestId}/reject`, body)
  },
}
