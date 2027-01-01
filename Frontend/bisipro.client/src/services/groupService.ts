import { apiService, type ApiResponse, type PagedResponse } from "@/config/apiService"
import { BisiType } from "@/enums/enum"


export type Group = {
  groupId: string
  groupName: string
  description: string
  bisiType: BisiType
  monthlyAmount: number
  totalMembers: number
  durationInMonths: number
  startDate: string
  endDate: string | null
  collectionDay: number
  auctionDay: number
  /** When the chitti opens, e.g. "18:30:00". */
  chittiTime: string | null
  lateFee: number
  gracePeriod: number
  isActive: boolean
  /** Present for groups that have an existing single-agent assignment. */
  agentId?: string | null
  /** Supported when the group details API returns all assigned agents. */
  agentIds?: string[],
  isMember?: boolean
  isRequested?: boolean
}

/** Lightweight group option returned by GET /api/Group/dropdown */
export type GroupDropdownItem = {
  id: string
  groupName: string
}

/** A group membership returned by GET /api/Group/my-groups. */
export type MyGroup = {
  groupMemberId: string
  groupId: string
  groupName: string
  description: string | null
  bisiType: BisiType
  monthlyAmount: number
  payableAmount: number
  totalMembers: number
  joinedMembers: number
  durationInMonths: number
  collectionDay: number
  auctionDay: number | null
  chittiTime: string | null
  startDate: string
  endDate: string | null
  joinedDate: string
  exitDate: string | null
  isGroupActive: boolean
  isMembershipActive: boolean
  isActive: boolean
}

export type MyGroupsQueryParams = {
  pageNumber?: number
  pageSize?: number
  search?: string
  isActive?: boolean
  bisiType?: BisiType
}

export type GroupQueryParams = {
  search?: string
  pageNumber?: number
  pageSize?: number
  bisiType?: BisiType
  isActive?: boolean
  startDateFrom?: string
  startDateTo?: string
  sortBy?: string
  sortOrder?: "asc" | "desc"
}

/** Maps the POST /api/Group request body */
export type CreateGroupRequest = {
  groupName: string
  description: string
  bisiType: BisiType
  monthlyAmount: number
  totalMembers: number
  durationInMonths: number
  startDate: string         // ISO date string e.g. "2025-01-01"
  collectionDay: number     // Day of month (1-31)
  auctionDay: number | null // null when bisiType is not Auction
  chittiTime: string | null // "HH:mm:ss", required when bisiType is Auction
  lateFee: number
  gracePeriod: number
}

/** Maps the PUT /api/Group/{groupId} request body. */
export type UpdateGroupRequest = CreateGroupRequest & {
  isActive: boolean
}

export type AssignGroupAgentsRequest = {
  agentIds: string[]
}

export type GroupListResponse = ApiResponse<PagedResponse<Group>>
export type GroupResponse = ApiResponse<Group>
export type GroupDropdownResponse = ApiResponse<GroupDropdownItem[]>
export type JoinGroupResponse = ApiResponse<boolean>

export const groupService = {
  getMyGroups(params: MyGroupsQueryParams = {}) {
    return apiService.get<ApiResponse<PagedResponse<MyGroup>>>("Group/my-groups", {
      params: {
        PageNumber: params.pageNumber,
        PageSize: params.pageSize,
        Search: params.search,
        IsActive: params.isActive,
        BisiType: params.bisiType,
      },
    })
  },

  getGroups(params: GroupQueryParams = {}) {
    return apiService.get<GroupListResponse>("Group", {
      params,
    })
  },

  getAllGroups(params: GroupQueryParams = {}) {
    return apiService.get<GroupListResponse>("Group/all", {
      params,
    })
  },

  getGroupById(groupId: string) {
    return apiService.get<GroupResponse>(`Group/${groupId}`)
  },

  getGroupDropdown() {
    return apiService.get<GroupDropdownResponse>("Group/dropdown")
  },

  createGroup(body: CreateGroupRequest) {
    return apiService.post<GroupResponse, CreateGroupRequest>("Group", body)
  },

  updateGroup(groupId: string, body: UpdateGroupRequest) {
    return apiService.put<GroupResponse, UpdateGroupRequest>(`Group/${groupId}`, body)
  },

  assignAgents(groupId: string, body: AssignGroupAgentsRequest) {
    return apiService.put<ApiResponse<boolean>, AssignGroupAgentsRequest>(
      `Group/${groupId}/assign-agents`,
      body,
    )
  },

  /** Sends a join request for the authenticated user. */
  requestToJoinGroup(groupId: string) {
    return apiService.post<JoinGroupResponse, null>(`Group/${groupId}/join`, null)
  },
}
