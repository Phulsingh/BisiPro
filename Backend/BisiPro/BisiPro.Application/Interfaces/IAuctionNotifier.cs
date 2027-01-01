using BisiPro.Contracts.DTO_s.Auctions;

namespace BisiPro.Application.Interfaces
{
    /// <summary>Tells everyone watching a group's auction that it changed.</summary>
    public interface IAuctionNotifier
    {
        Task AuctionChangedAsync(AuctionStateResponse state);
    }
}
