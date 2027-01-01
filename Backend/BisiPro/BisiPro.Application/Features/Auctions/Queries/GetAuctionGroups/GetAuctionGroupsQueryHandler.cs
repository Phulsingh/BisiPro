using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Auctions;
using BisiPro.Domain.Enums;
using BisiPro.Domain.Services;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Queries.GetAuctionGroups
{
    public class GetAuctionGroupsQueryHandler
        : IRequestHandler<
            GetAuctionGroupsQuery,
            ApiResponse<List<AuctionGroupResponse>>>
    {
        private readonly IAuctionRepository _auctionRepository;

        public GetAuctionGroupsQueryHandler(
            IAuctionRepository auctionRepository)
        {
            _auctionRepository = auctionRepository;
        }

        public async Task<ApiResponse<List<AuctionGroupResponse>>> Handle(
            GetAuctionGroupsQuery query,
            CancellationToken cancellationToken)
        {
            var groups = await _auctionRepository.GetAuctionGroupsAsync(
                query.IsAdmin ? null : query.UserId,
                cancellationToken);

            var auctions = await _auctionRepository.GetCurrentAsync(
                groups.Select(x => x.Id).ToList(),
                cancellationToken);

            var today = AuctionSchedule.GetToday(DateTime.UtcNow);

            var data = groups
                .Select(group =>
                {
                    var auction = auctions.FirstOrDefault(
                        x => x.GroupId == group.Id);

                    var next = AuctionSchedule.GetNext(group, today);

                    var date = auction?.AuctionDate ?? next?.Date;

                    return new AuctionGroupResponse
                    {
                        GroupId = group.Id,
                        GroupName = group.GroupName,
                        Status = auction?.Status ?? AuctionStatus.Scheduled,
                        Cycle = auction?.CycleNumber
                            ?? next?.Cycle
                            ?? group.DurationInMonths,
                        TotalCycles = group.DurationInMonths,
                        AuctionDate = date,
                        ChittiTime = group.ChittiTime,
                        IsToday = date == today
                    };
                })
                // Nearest auction first, finished groups last
                .OrderBy(x => x.AuctionDate ?? DateOnly.MaxValue)
                .ToList();

            return new ApiResponse<List<AuctionGroupResponse>>
            {
                IsSuccess = true,
                Data = data
            };
        }
    }
}
