using BisiPro.Contracts.Common;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Commands.StartAuction
{
    public class StartAuctionCommand : IRequest<ApiResponse<bool>>
    {
        public Guid GroupId { get; }

        public Guid AdminId { get; }

        public StartAuctionCommand(Guid groupId, Guid adminId)
        {
            GroupId = groupId;
            AdminId = adminId;
        }
    }
}
