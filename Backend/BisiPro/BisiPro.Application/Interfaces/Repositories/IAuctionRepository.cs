using BisiPro.Contracts.DTO_s.Auctions;
using BisiPro.Domain.Entities;

namespace BisiPro.Application.Interfaces.Repositories
{
    public interface IAuctionRepository
    {
        /// <summary>
        /// Active groups of type Auction. With a user, only the groups where
        /// that user is an active member.
        /// </summary>
        Task<List<Group>> GetAuctionGroupsAsync(
            Guid? userId,
            CancellationToken cancellationToken);

        /// <summary>Active members, with the cycle they already won in.</summary>
        Task<List<AuctionMemberResponse>> GetMembersAsync(
            Guid groupId,
            CancellationToken cancellationToken);

        /// <returns>Null when the user is not an active member.</returns>
        Task<Guid?> GetMemberIdAsync(
            Guid groupId,
            Guid userId,
            CancellationToken cancellationToken);

        /// <summary>Loads the auction and its bolis with change tracking.</summary>
        Task<Auction?> GetByIdAsync(
            Guid id,
            CancellationToken cancellationToken);

        /// <summary>
        /// The auction to show for each group: the one that is running, or the
        /// last one while its result is still recent. Read-only.
        /// </summary>
        Task<List<Auction>> GetCurrentAsync(
            IReadOnlyCollection<Guid> groupIds,
            CancellationToken cancellationToken);

        /// <summary>
        /// True when the group has an auction running, or already had one in the
        /// month of the given date. Cancelled auctions do not count.
        /// </summary>
        Task<bool> HasAuctionAsync(
            Guid groupId,
            DateOnly date,
            CancellationToken cancellationToken);

        Task<List<Guid>> GetLiveIdsAsync(
            CancellationToken cancellationToken);

        /// <summary>
        /// Live auctions that have a boli, with the time their count started.
        /// </summary>
        Task<Dictionary<Guid, DateTime>> GetRunningCountsAsync(
            CancellationToken cancellationToken);

        Task AddAsync(
            Auction auction,
            CancellationToken cancellationToken);

        /// <returns>
        /// False when someone else changed the auction at the same moment.
        /// Nothing is saved then.
        /// </returns>
        Task<bool> TrySaveChangesAsync(
            CancellationToken cancellationToken);
    }
}
