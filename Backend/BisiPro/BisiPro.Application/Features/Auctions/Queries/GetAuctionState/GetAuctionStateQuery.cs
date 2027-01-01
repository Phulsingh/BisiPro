using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Auctions;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Queries.GetAuctionState
{
    public class GetAuctionStateQuery
        : IRequest<ApiResponse<AuctionStateResponse>>
    {
        public Guid GroupId { get; }

        public Guid UserId { get; }

        public bool IsAdmin { get; }

        public GetAuctionStateQuery(Guid groupId, Guid userId, bool isAdmin)
        {
            GroupId = groupId;
            UserId = userId;
            IsAdmin = isAdmin;
        }
    }
}
