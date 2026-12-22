import { apiService, type ApiResponse } from "@/config/apiService"

export type UserDashboardActivity = {
  id: string
  activityType: number
  message: string
  userId: string
  groupId: string | null
  createdAt: string
}

export type UserDashboardData = {
  userId: string
  fullName: string
  kycStatus: string
  totalJoinedGroups: number
  activeGroups: number
  inactiveGroups: number
  totalMonthlyContribution: number
  pendingJoinRequests: number
  approvedJoinRequests: number
  rejectedJoinRequests: number
  cancelledJoinRequests: number
  recentActivities: UserDashboardActivity[]
}

export type UserDashboardResponse = ApiResponse<UserDashboardData>

export const UserDashboardService = {
  getUserDashboard() {
    return apiService.get<UserDashboardResponse>("Dashboard/user")
  },
}
