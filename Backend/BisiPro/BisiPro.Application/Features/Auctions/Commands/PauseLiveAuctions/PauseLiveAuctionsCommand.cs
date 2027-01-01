using MediatR;

namespace BisiPro.Application.Features.Auctions.Commands.PauseLiveAuctions
{
    /// <summary>
    /// Pauses every live auction when the server starts. Otherwise a member
    /// could win while nobody was able to place a boli. Returns how many
    /// auctions were paused.
    /// </summary>
    public class PauseLiveAuctionsCommand : IRequest<int>
    {
    }
}
