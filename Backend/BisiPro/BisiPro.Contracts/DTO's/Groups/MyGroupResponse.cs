using BisiPro.Domain.Enums;

namespace BisiPro.Contracts.DTO_s.Groups
{
    public class MyGroupResponse
    {
        public Guid GroupMemberId { get; set; }

        public Guid GroupId { get; set; }

        public string GroupName { get; set; } = string.Empty;

        public string? Description { get; set; }

        public BisiType BisiType { get; set; }

        public decimal MonthlyAmount { get; set; }

        public decimal PayableAmount { get; set; }

        public int TotalMembers { get; set; }

        public int JoinedMembers { get; set; }

        public int DurationInMonths { get; set; }

        public int CollectionDay { get; set; }

        public int? AuctionDay { get; set; }

        public TimeOnly? ChittiTime { get; set; }

        public DateOnly StartDate { get; set; }

        public DateOnly? EndDate { get; set; }

        public DateOnly JoinedDate { get; set; }

        public DateOnly? ExitDate { get; set; }

        public bool IsGroupActive { get; set; }

        public bool IsMembershipActive { get; set; }

        public bool IsActive =>
            IsGroupActive && IsMembershipActive;
    }
}