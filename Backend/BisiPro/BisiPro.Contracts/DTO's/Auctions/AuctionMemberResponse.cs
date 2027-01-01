namespace BisiPro.Contracts.DTO_s.Auctions
{
    public class AuctionMemberResponse
    {
        public Guid MemberId { get; set; }

        public string Name { get; set; } = string.Empty;

        /// <summary>
        /// Set when this member already won. They cannot place a boli again.
        /// </summary>
        public int? WonInCycle { get; set; }
    }
}
