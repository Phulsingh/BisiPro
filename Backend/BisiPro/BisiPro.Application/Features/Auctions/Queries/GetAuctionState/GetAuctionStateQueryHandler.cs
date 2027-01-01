using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Auctions;
using BisiPro.Domain.Enums;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Queries.GetAuctionState
{
    public class GetAuctionStateQueryHandler
        : IRequestHandler<
            GetAuctionStateQuery,
            ApiResponse<AuctionStateResponse>>
    {
        private readonly IGroupRepository _groupRepository;
        private readonly IAuctionRepository _auctionRepository;
        private readonly AuctionStateService _auctionStateService;

        public GetAuctionStateQueryHandler(
            IGroupRepository groupRepository,
            IAuctionRepository auctionRepository,
            AuctionStateService auctionStateService)
        {
            _groupRepository = groupRepository;
            _auctionRepository = auctionRepository;
            _auctionStateService = auctionStateService;
        }

        public async Task<ApiResponse<AuctionStateResponse>> Handle(
            GetAuctionStateQuery query,
            CancellationToken cancellationToken)
        {
            var group = await _groupRepository.GetDetailsByIdAsync(
                query.GroupId,
                cancellationToken);

            var memberId = await _auctionRepository.GetMemberIdAsync(
                query.GroupId,
                query.UserId,
                cancellationToken);

            // The same answer in every case, so a user cannot find out
            // about groups they are not in.
            if (group == null ||
                group.BisiType != BisiType.Auction ||
                (!query.IsAdmin && memberId == null))
            {
                return new ApiResponse<AuctionStateResponse>
                {
                    IsSuccess = false,
                    Error = "Auction not found."
                };
            }

            var state = await _auctionStateService.GetAsync(
                group,
                cancellationToken);

            state.MyMemberId = memberId;

            return new ApiResponse<AuctionStateResponse>
            {
                IsSuccess = true,
                Data = state
            };
        }
    }
}
