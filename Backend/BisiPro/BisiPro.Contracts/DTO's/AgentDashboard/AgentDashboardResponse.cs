using BisiPro.Contracts.DTO_s.AdminDashboard;

namespace BisiPro.Contracts.DTO_s.Dashboard
{
    public class AgentDashboardResponse
    {
        // Group Statistics
        public int TotalAssignedGroups { get; set; }

        public int ActiveGroups { get; set; }

        public int InactiveGroups { get; set; }

        // Member Statistics
        public int TotalMembers { get; set; }

        public int ActiveMembers { get; set; }

        public int InactiveMembers { get; set; }

        // Join Request Statistics
        public int PendingJoinRequests { get; set; }

        public int ApprovedJoinRequests { get; set; }

        public int RejectedJoinRequests { get; set; }

        // Assigned Groups
        public List<AgentGroupSummaryResponse> AssignedGroups
        { get; set; } = new();

        // Recent Activities
        public List<RecentActivityResponse> RecentActivities
        { get; set; } = new();
    }
}