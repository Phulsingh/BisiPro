using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Auctions;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Commands.PlaceBoli
{
    public class PlaceBoliCommand : IRequest<ApiResponse<bool>>
    {
        public Guid AuctionId { get; }

        /// <summary>The signed-in user, from the JWT.</summary>
        public Guid UserId { get; }

        public bool IsAdmin { get; }

        public PlaceBoliRequest Request { get; }

        public PlaceBoliCommand(
            Guid auctionId,
            Guid userId,
            bool isAdmin,
            PlaceBoliRequest request)
        {
            AuctionId = auctionId;
            UserId = userId;
            IsAdmin = isAdmin;
            Request = request;
        }
    }
}
