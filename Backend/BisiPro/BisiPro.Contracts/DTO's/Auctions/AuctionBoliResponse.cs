namespace BisiPro.Contracts.DTO_s.Auctions
{
    public class AuctionBoliResponse
    {
        public Guid Id { get; set; }

        public Guid MemberId { get; set; }

        public string MemberName { get; set; } = string.Empty;

        public decimal Amount { get; set; }

        /// <summary>How much it beat the previous boli by.</summary>
        public decimal Raise { get; set; }

        /// <summary>Auction clock when the boli was placed.</summary>
        public long PlacedAtMs { get; set; }
    }
}
