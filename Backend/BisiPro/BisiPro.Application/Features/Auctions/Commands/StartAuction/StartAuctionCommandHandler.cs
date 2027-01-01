using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using BisiPro.Domain.Services;
using MediatR;
using System.Globalization;

namespace BisiPro.Application.Features.Auctions.Commands.StartAuction
{
    public class StartAuctionCommandHandler
        : IRequestHandler<StartAuctionCommand, ApiResponse<bool>>
    {
        private const string AlreadyHeldMessage =
            "This group already has an auction this month.";

        private readonly IGroupRepository _groupRepository;
        private readonly IAuctionRepository _auctionRepository;
        private readonly IActivityLogRepository _activityLogRepository;
        private readonly AuctionStateService _auctionStateService;

        public StartAuctionCommandHandler(
            IGroupRepository groupRepository,
            IAuctionRepository auctionRepository,
            IActivityLogRepository activityLogRepository,
            AuctionStateService auctionStateService)
        {
            _groupRepository = groupRepository;
            _auctionRepository = auctionRepository;
            _activityLogRepository = activityLogRepository;
            _auctionStateService = auctionStateService;
        }

        public async Task<ApiResponse<bool>> Handle(
            StartAuctionCommand command,
            CancellationToken cancellationToken)
        {
            // 1. Validate Group

            var group = await _groupRepository.GetDetailsByIdAsync(
                command.GroupId,
                cancellationToken);

            if (group == null)
            {
                return Failure("Group not found.");
            }

            if (!group.IsActive)
            {
                return Failure("Group is inactive.");
            }

            if (group.BisiType != BisiType.Auction)
            {
                return Failure(
                    "Only a group of type Auction can have an auction.");
            }

            // 2. Validate Auction Day And Time

            var now = DateTime.UtcNow;

            var today = AuctionSchedule.GetToday(now);

            if (AuctionSchedule.GetNext(group, today) is not { } next)
            {
                return Failure("This group has no auction left.");
            }

            if (next.Date != today)
            {
                var date = next.Date.ToString(
                    "d MMMM yyyy",
                    CultureInfo.InvariantCulture);

                return Failure(
                    $"This group's auction can only start on {date}.");
            }

            if (AuctionSchedule.GetTimeUntilOpen(group, now) > TimeSpan.Zero)
            {
                var time = group.ChittiTime?.ToString(
                    "h:mm tt",
                    CultureInfo.InvariantCulture);

                return Failure(
                    $"This group's auction can only start from {time}.");
            }

            if (await _auctionRepository.HasAuctionAsync(
                group.Id,
                today,
                cancellationToken))
            {
                return Failure(AlreadyHeldMessage);
            }

            // 3. Validate Members And Pot

            var members = await _auctionRepository.GetMembersAsync(
                group.Id,
                cancellationToken);

            if (members.Count < 2)
            {
                return Failure("The group needs at least 2 members.");
            }

            if (members.All(x => x.WonInCycle != null))
            {
                return Failure("Every member of this group has already won.");
            }

            var potAmount = Auction.CalculatePot(
                group.MonthlyAmount,
                members.Count);

            if (potAmount <= Auction.DefaultMinimumRaise)
            {
                return Failure("The pot is too small for an auction.");
            }

            // 4. Start Auction

            var auction = Auction.Start(
                group.Id,
                next.Cycle,
                today,
                potAmount,
                members.Count,
                command.AdminId,
                now);

            await _auctionRepository.AddAsync(
                auction,
                cancellationToken);

            await _activityLogRepository.AddAsync(
                new ActivityLog
                {
                    ActivityType = ActivityType.AuctionStarted,
                    Message =
                        $"The auction of group '{group.GroupName}' started.",
                    UserId = command.AdminId,
                    GroupId = group.Id,
                    CreatedAt = now
                },
                cancellationToken);

            if (!await _auctionRepository.TrySaveChangesAsync(
                cancellationToken))
            {
                return Failure(AlreadyHeldMessage);
            }

            // 5. Tell Everyone

            await _auctionStateService.PublishAsync(group.Id);

            return new ApiResponse<bool>
            {
                IsSuccess = true,
                Data = true
            };
        }

        private static ApiResponse<bool> Failure(string message)
        {
            return new ApiResponse<bool>
            {
                IsSuccess = false,
                Data = false,
                Error = message
            };
        }
    }
}
