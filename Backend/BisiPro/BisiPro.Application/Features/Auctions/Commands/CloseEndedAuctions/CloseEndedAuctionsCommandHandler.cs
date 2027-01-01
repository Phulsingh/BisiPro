using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Commands.CloseEndedAuctions
{
    public class CloseEndedAuctionsCommandHandler
        : IRequestHandler<CloseEndedAuctionsCommand, DateTime?>
    {
        private readonly IAuctionRepository _auctionRepository;
        private readonly IActivityLogRepository _activityLogRepository;
        private readonly AuctionStateService _auctionStateService;

        public CloseEndedAuctionsCommandHandler(
            IAuctionRepository auctionRepository,
            IActivityLogRepository activityLogRepository,
            AuctionStateService auctionStateService)
        {
            _auctionRepository = auctionRepository;
            _activityLogRepository = activityLogRepository;
            _auctionStateService = auctionStateService;
        }

        public async Task<DateTime?> Handle(
            CloseEndedAuctionsCommand command,
            CancellationToken cancellationToken)
        {
            var counts = await _auctionRepository.GetRunningCountsAsync(
                cancellationToken);

            DateTime? nextEnd = null;

            foreach (var (auctionId, countStartedAt) in counts)
            {
                var endsAt = countStartedAt + Auction.CountDuration;

                if (endsAt > DateTime.UtcNow)
                {
                    nextEnd = nextEnd < endsAt ? nextEnd : endsAt;
                    continue;
                }

                await CloseAsync(auctionId, cancellationToken);
            }

            return nextEnd;
        }

        private async Task CloseAsync(
            Guid auctionId,
            CancellationToken cancellationToken)
        {
            var auction = await _auctionRepository.GetByIdAsync(
                auctionId,
                cancellationToken);

            var now = DateTime.UtcNow;

            // A boli saved a moment ago may have started the count again
            if (auction == null || !auction.TryClose(now))
            {
                return;
            }

            var members = await _auctionRepository.GetMembersAsync(
                auction.GroupId,
                cancellationToken);

            var winner = members.FirstOrDefault(
                x => x.MemberId == auction.WinnerMemberId);

            await _activityLogRepository.AddAsync(
                new ActivityLog
                {
                    ActivityType = ActivityType.AuctionCompleted,
                    Message =
                        $"{winner?.Name ?? "A member"} won the auction for cycle " +
                        $"{auction.CycleNumber} with {auction.WinningAmount:0}.",
                    GroupId = auction.GroupId,
                    CreatedAt = now
                },
                cancellationToken);

            if (await _auctionRepository.TrySaveChangesAsync(
                cancellationToken))
            {
                await _auctionStateService.PublishAsync(auction.GroupId);
            }
        }
    }
}
