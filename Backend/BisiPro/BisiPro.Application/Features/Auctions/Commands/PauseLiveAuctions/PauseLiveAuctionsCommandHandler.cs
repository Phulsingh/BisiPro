using BisiPro.Application.Interfaces.Repositories;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Commands.PauseLiveAuctions
{
    public class PauseLiveAuctionsCommandHandler
        : IRequestHandler<PauseLiveAuctionsCommand, int>
    {
        private readonly IAuctionRepository _auctionRepository;
        private readonly AuctionStateService _auctionStateService;

        public PauseLiveAuctionsCommandHandler(
            IAuctionRepository auctionRepository,
            AuctionStateService auctionStateService)
        {
            _auctionRepository = auctionRepository;
            _auctionStateService = auctionStateService;
        }

        public async Task<int> Handle(
            PauseLiveAuctionsCommand command,
            CancellationToken cancellationToken)
        {
            var auctionIds = await _auctionRepository.GetLiveIdsAsync(
                cancellationToken);

            var pausedCount = 0;

            foreach (var auctionId in auctionIds)
            {
                var auction = await _auctionRepository.GetByIdAsync(
                    auctionId,
                    cancellationToken);

                if (auction == null)
                {
                    continue;
                }

                auction.PauseAfterRestart(DateTime.UtcNow);

                if (await _auctionRepository.TrySaveChangesAsync(
                    cancellationToken))
                {
                    pausedCount++;

                    await _auctionStateService.PublishAsync(auction.GroupId);
                }
            }

            return pausedCount;
        }
    }
}
