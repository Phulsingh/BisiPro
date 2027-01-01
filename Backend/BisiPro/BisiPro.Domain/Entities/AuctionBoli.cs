using BisiPro.Domain.Base;

namespace BisiPro.Domain.Entities
{
    /// <summary>One boli (bid) placed in an auction.</summary>
    public class AuctionBoli : BaseEntity
    {
        public Guid AuctionId { get; set; }

        public Guid GroupMemberId { get; set; }

        public decimal Amount { get; set; }

        /// <summary>How much it beat the previous boli by.</summary>
        public decimal Raise { get; set; }

        public DateTime PlacedAt { get; set; }

        /// <summary>Auction clock when it was placed, without paused time.</summary>
        public long PlacedAtMs { get; set; }

        /// <summary>
        /// The user who placed it: the member, or the Admin on their behalf.
        /// </summary>
        public Guid PlacedByUserId { get; set; }

        public Auction Auction { get; set; } = null!;

        public GroupMember GroupMember { get; set; } = null!;
    }
}
