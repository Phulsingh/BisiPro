import { apiService, type ApiResponse } from "@/config/apiService"
import type { BisiType } from "@/enums/enum"

/** A savings group currently assigned to the authenticated agent. */
export type AssignedGroup = {
  groupId: string
  groupName: string
  bisiType: BisiType
  monthlyAmount: number
  totalMembers: number
  joinedMembers: number
  availableSlots: number
  occupancyPercentage: number
  collectionDay: number
  startDate: string
  endDate: string | null
  isActive: boolean
}

/** An activity item recorded for an agent's assigned groups. */
export type AgentDashboardActivity = {
  id: string
  activityType: number
  message: string
  userId: string
  groupId: string
  createdAt: string
}

export type AgentDashboardData = {
  totalAssignedGroups: number
  activeGroups: number
  inactiveGroups: number
  totalMembers: number
  activeMembers: number
  inactiveMembers: number
  pendingJoinRequests: number
  approvedJoinRequests: number
  rejectedJoinRequests: number
  assignedGroups: AssignedGroup[]
  recentActivities: AgentDashboardActivity[]
}

export type AgentDashboardResponse = ApiResponse<AgentDashboardData>

export const AgentDashboardService = {
  getAgentDashboard() {
    return apiService.get<AgentDashboardResponse>("Dashboard/agent")
  },
}
