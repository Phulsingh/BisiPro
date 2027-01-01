
namespace BisiPro.Domain.Enums
{
    public enum AuctionStatus
    {
        /// <summary>
        /// The auction has not started yet. This is only shown to the client;
        /// an auction is saved in the database when it starts.
        /// </summary>
        Scheduled = 1,
        Live = 2,
        Paused = 3,
        Sold = 4,
        Cancelled = 5
    }
}
