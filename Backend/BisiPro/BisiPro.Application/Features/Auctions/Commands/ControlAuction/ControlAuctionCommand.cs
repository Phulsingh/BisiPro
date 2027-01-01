using BisiPro.Contracts.Common;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Commands.ControlAuction
{
    public enum AuctionControl
    {
        Pause,
        Resume,
        Cancel
    }

    public class ControlAuctionCommand : IRequest<ApiResponse<bool>>
    {
        public Guid AuctionId { get; }

        public Guid AdminId { get; }

        public AuctionControl Control { get; }

        public ControlAuctionCommand(
            Guid auctionId,
            Guid adminId,
            AuctionControl control)
        {
            AuctionId = auctionId;
            AdminId = adminId;
            Control = control;
        }
    }
}
