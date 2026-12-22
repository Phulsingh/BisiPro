using BisiPro.Contracts.DTO_s.AdminDashboard;

namespace BisiPro.Contracts.DTO_s.Dashboard
{
    public class UserDashboardResponse
    {
        // =====================================
        // 1. USER INFORMATION
        // =====================================

        public Guid UserId { get; set; }

        public string FullName { get; set; } = string.Empty;

        public string KycStatus { get; set; } = string.Empty;

        // =====================================
        // 2. GROUP STATISTICS
        // =====================================

        public int TotalJoinedGroups { get; set; }

        public int ActiveGroups { get; set; }

        public int InactiveGroups { get; set; }

        // =====================================
        // 3. CONTRIBUTION STATISTICS
        // =====================================

        public decimal TotalMonthlyContribution { get; set; }

        // =====================================
        // 4. JOIN REQUEST STATISTICS
        // =====================================

        public int PendingJoinRequests { get; set; }

        public int ApprovedJoinRequests { get; set; }

        public int RejectedJoinRequests { get; set; }

        public int CancelledJoinRequests { get; set; }


        public List<RecentActivityResponse> RecentActivities
        { get; set; } = new();
    }
}