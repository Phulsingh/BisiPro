using BisiPro.Domain.Enums;

namespace BisiPro.Contracts.DTO_s.Auctions
{
    /// <summary>One Auction group in the list, with its current auction.</summary>
    public class AuctionGroupResponse
    {
        public Guid GroupId { get; set; }

        public string GroupName { get; set; } = string.Empty;

        public AuctionStatus Status { get; set; }

        public int Cycle { get; set; }

        public int TotalCycles { get; set; }

        /// <summary>Null when the group has no auction left.</summary>
        public DateOnly? AuctionDate { get; set; }

        /// <summary>When the chitti opens. Null when the group has no time.</summary>
        public TimeOnly? ChittiTime { get; set; }

        /// <summary>True when the auction day is today.</summary>
        public bool IsToday { get; set; }
    }
}
