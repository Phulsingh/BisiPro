using BisiPro.Domain.Enums;

namespace BisiPro.Contracts.DTO_s.Dashboard
{
    public class AgentGroupSummaryResponse
    {
        public Guid GroupId { get; set; }

        public string GroupName { get; set; } = string.Empty;

        public BisiType BisiType { get; set; }

        public decimal MonthlyAmount { get; set; }

        public int TotalMembers { get; set; }

        public int JoinedMembers { get; set; }

        public int AvailableSlots { get; set; }

        public decimal OccupancyPercentage { get; set; }

        public int CollectionDay { get; set; }

        public DateOnly StartDate { get; set; }

        public DateOnly? EndDate { get; set; }

        public bool IsActive { get; set; }
    }
}