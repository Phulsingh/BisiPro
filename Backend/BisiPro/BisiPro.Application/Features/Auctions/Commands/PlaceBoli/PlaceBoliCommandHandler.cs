using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using MediatR;

namespace BisiPro.Application.Features.Auctions.Commands.PlaceBoli
{
    public class PlaceBoliCommandHandler
        : IRequestHandler<PlaceBoliCommand, ApiResponse<bool>>
    {
        private readonly IAuctionRepository _auctionRepository;
        private readonly AuctionStateService _auctionStateService;

        public PlaceBoliCommandHandler(
            IAuctionRepository auctionRepository,
            AuctionStateService auctionStateService)
        {
            _auctionRepository = auctionRepository;
            _auctionStateService = auctionStateService;
        }

        public async Task<ApiResponse<bool>> Handle(
            PlaceBoliCommand command,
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

            // 2. Find The Member
            // A user can only place a boli for themselves

            var memberId = command.IsAdmin
                ? command.Request.MemberId
                : await _auctionRepository.GetMemberIdAsync(
                    auction.GroupId,
                    command.UserId,
                    cancellationToken);

            var members = await _auctionRepository.GetMembersAsync(
                auction.GroupId,
                cancellationToken);

            var member = members.FirstOrDefault(
                x => x.MemberId == memberId);

            if (member == null)
            {
                return Failure(command.IsAdmin
                    ? "Choose a member of this group."
                    : "Auction not found.");
            }

            if (member.WonInCycle != null)
            {
                return Failure(
                    $"{member.Name} already won in cycle {member.WonInCycle}.");
            }

            // 3. Place Boli

            var error = auction.PlaceBoli(
                member.MemberId,
                command.Request.Amount,
                command.UserId,
                DateTime.UtcNow);

            if (error != null)
            {
                return Failure(error);
            }

            if (!await _auctionRepository.TrySaveChangesAsync(
                cancellationToken))
            {
                return Failure(
                    "Someone placed a boli just before you. " +
                    "Check the highest boli and try again.");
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
