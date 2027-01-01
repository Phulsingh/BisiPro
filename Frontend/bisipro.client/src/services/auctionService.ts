import { HubConnectionBuilder, LogLevel } from "@microsoft/signalr"

import { apiService, type ApiResponse } from "@/config/apiService"
import { getConfig } from "@/config/configService"
import { tokenStorage } from "@/config/tokenStorage"
import type { AuctionStatus } from "@/enums/enum"

export type AuctionMember = {
  memberId: string
  name: string
  /** Set when this member already won. They cannot place a boli again. */
  wonInCycle: number | null
}

export type Boli = {
  id: string
  memberId: string
  memberName: string
  amount: number
  /** How much it beat the previous boli by. */
  raise: number
  /** Auction clock when the boli was placed. */
  placedAtMs: number
}

/** The whole auction of one group, from the API and from every live update. */
export type AuctionState = {
  groupId: string
  groupName: string
  /** Null until the Admin starts the auction. */
  auctionId: string | null
  status: AuctionStatus
  /** Goes up with every change of the same auction. */
  version: number
  cycle: number
  totalCycles: number
  /** Null when the group has no auction left. */
  auctionDate: string | null
  /** When the chitti opens, e.g. "18:30:00". Null when the group has no time. */
  chittiTime: string | null
  /** True on the auction day, from the chitti time on, while the auction can be started. */
  canStart: boolean
  /** On the auction day, how long until the auction can be started. Otherwise null. */
  opensInMs: number | null
  monthlyAmount: number
  memberCount: number
  potAmount: number
  minimumRaise: number
  /** The lowest amount the next boli can have. */
  minimumBoli: number
  /** For the highest boli. Null before the first boli. */
  winnerReceives: number | null
  memberSaves: number | null
  callSeconds: number
  callCount: number
  clockMs: number
  sinceLastBoliMs: number
  /** Null in live updates, because those go to the whole group. */
  myMemberId: string | null
  winnerMemberId: string | null
  members: AuctionMember[]
  /** Newest first, so the first one is always the highest. */
  bolis: Boli[]
}

/** One Auction group in the list, with its current auction. */
export type AuctionGroup = {
  groupId: string
  groupName: string
  status: AuctionStatus
  cycle: number
  totalCycles: number
  /** Null when the group has no auction left. */
  auctionDate: string | null
  chittiTime: string | null
  isToday: boolean
}

export const auctionService = {
  /** All Auction groups for the Admin, and only their own for a user. */
  getGroups() {
    return apiService.get<ApiResponse<AuctionGroup[]>>("Auction")
  },

  getAuction(groupId: string) {
    return apiService.get<ApiResponse<AuctionState>>(`Auction/group/${encodeURIComponent(groupId)}`)
  },

  /** Admin only, on the auction day of the group. */
  start(groupId: string) {
    return apiService.post<ApiResponse<boolean>, null>(`Auction/group/${groupId}/start`, null)
  },

  /** Admin only. */
  pause(auctionId: string) {
    return apiService.post<ApiResponse<boolean>, null>(`Auction/${auctionId}/pause`, null)
  },

  /** Admin only. */
  resume(auctionId: string) {
    return apiService.post<ApiResponse<boolean>, null>(`Auction/${auctionId}/resume`, null)
  },

  /** Admin only. */
  cancel(auctionId: string) {
    return apiService.post<ApiResponse<boolean>, null>(`Auction/${auctionId}/cancel`, null)
  },

  /** A user always places it for themselves. The Admin must give the member. */
  placeBoli(auctionId: string, amount: number, memberId?: string) {
    return apiService.post<ApiResponse<boolean>, { amount: number; memberId?: string }>(`Auction/${auctionId}/bolis`, { amount, memberId })
  },

  /** The live connection. It is not started yet; see useAuction. */
  createConnection() {
    return new HubConnectionBuilder()
      .withUrl(`${getConfig().apiBaseUrl}hubs/auction`, {
        accessTokenFactory: () => tokenStorage.getAccessToken() ?? "",
      })
      .configureLogging(LogLevel.None)
      .build()
  },
}
