using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Commands.ControlAuction
{
    public class ControlAuctionCommandHandler
        : IRequestHandler<ControlAuctionCommand, ApiResponse<bool>>
    {
        private readonly IAuctionRepository _auctionRepository;
        private readonly IActivityLogRepository _activityLogRepository;
        private readonly AuctionStateService _auctionStateService;

        public ControlAuctionCommandHandler(
            IAuctionRepository auctionRepository,
            IActivityLogRepository activityLogRepository,
            AuctionStateService auctionStateService)
        {
            _auctionRepository = auctionRepository;
            _activityLogRepository = activityLogRepository;
            _auctionStateService = auctionStateService;
        }

        public async Task<ApiResponse<bool>> Handle(
            ControlAuctionCommand command,
            CancellationToken cancellationToken)
        {
            // 1. Get Auction

            var auction = await _auctionRepository.GetByIdAsync(
                command.AuctionId,
                cancellationToken);

            if (auction == null)
            {
                return Failure("Auction not found.");
            }

            // 2. Change Status

            var now = DateTime.UtcNow;

            var error = command.Control switch
            {
                AuctionControl.Pause => auction.Pause(command.AdminId, now),
                AuctionControl.Resume => auction.Resume(command.AdminId, now),
                AuctionControl.Cancel => auction.Cancel(command.AdminId, now),
                _ => throw new ArgumentOutOfRangeException(nameof(command))
            };

            if (error != null)
            {
                return Failure(error);
            }

            // 3. Activity Log (saved in the same transaction)

            if (command.Control == AuctionControl.Cancel)
            {
                await _activityLogRepository.AddAsync(
                    new ActivityLog
                    {
                        ActivityType = ActivityType.AuctionCancelled,
                        Message =
                            $"The auction for cycle {auction.CycleNumber} was cancelled.",
                        UserId = command.AdminId,
                        GroupId = auction.GroupId,
                        CreatedAt = now
                    },
                    cancellationToken);
            }

            if (!await _auctionRepository.TrySaveChangesAsync(
                cancellationToken))
            {
                return Failure("The auction just changed. Please try again.");
            }

            // 4. Tell Everyone

            await _auctionStateService.PublishAsync(auction.GroupId);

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
