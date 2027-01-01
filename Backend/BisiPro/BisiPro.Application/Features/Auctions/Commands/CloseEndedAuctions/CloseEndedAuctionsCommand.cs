using MediatR;

namespace BisiPro.Application.Features.Auctions.Commands.CloseEndedAuctions
{
    /// <summary>
    /// Sells every auction whose count has ended. Returns when the next running
    /// count ends (UTC), or null when no count is running.
    /// </summary>
    public class CloseEndedAuctionsCommand : IRequest<DateTime?>
    {
    }
}
