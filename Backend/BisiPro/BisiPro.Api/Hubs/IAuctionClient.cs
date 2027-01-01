using BisiPro.Contracts.DTO_s.Auctions;

namespace BisiPro.Api.Hubs
{
    /// <summary>The messages the server sends to the browser.</summary>
    public interface IAuctionClient
    {
        Task AuctionChanged(AuctionStateResponse state);
    }
}
