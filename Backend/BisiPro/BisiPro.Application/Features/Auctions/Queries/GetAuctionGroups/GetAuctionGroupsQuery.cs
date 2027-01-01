using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Auctions;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Queries.GetAuctionGroups
{
    /// <summary>
    /// The Auction groups the signed-in user can open: all of them for the
    /// Admin, and only their own groups for a user.
    /// </summary>
    public class GetAuctionGroupsQuery
        : IRequest<ApiResponse<List<AuctionGroupResponse>>>
    {
        public Guid UserId { get; }

        public bool IsAdmin { get; }

        public GetAuctionGroupsQuery(Guid userId, bool isAdmin)
        {
            UserId = userId;
            IsAdmin = isAdmin;
        }
    }
}
