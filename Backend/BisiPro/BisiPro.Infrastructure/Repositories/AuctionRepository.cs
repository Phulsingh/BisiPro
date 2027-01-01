using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.DTO_s.Auctions;
using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using BisiPro.Infrastructure.Persistence;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace BisiPro.Infrastructure.Repositories
{
    public class AuctionRepository : IAuctionRepository
    {
        // How long the result stays on the page after the auction ended
        private const int ResultVisibleHours = 24;

        private readonly ApplicationDbContext _context;

        public AuctionRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<Group>> GetAuctionGroupsAsync(
            Guid? userId,
            CancellationToken cancellationToken)
        {
            var query = _context.Groups
                .AsNoTracking()
                .Where(x =>
                    x.IsActive &&
                    x.BisiType == BisiType.Auction);

            if (userId.HasValue)
            {
                query = query.Where(x =>
                    x.Members.Any(m =>
                        m.UserId == userId.Value && m.IsActive));
            }

            return await query
                .OrderBy(x => x.GroupName)
                .ToListAsync(cancellationToken);
        }

        public async Task<List<AuctionMemberResponse>> GetMembersAsync(
            Guid groupId,
            CancellationToken cancellationToken)
        {
            return await _context.GroupMembers
                .AsNoTracking()
                .Where(x => x.GroupId == groupId && x.IsActive)
                .OrderBy(x => x.User.FirstName)
                .ThenBy(x => x.User.LastName)
                .ThenBy(x => x.Id)
                .Select(x => new AuctionMemberResponse
                {
                    MemberId = x.Id,
                    Name = x.User.FirstName + " " + x.User.LastName,
                    WonInCycle = _context.Auctions
                        .Where(a => a.WinnerMemberId == x.Id)
                        .Select(a => (int?)a.CycleNumber)
                        .FirstOrDefault()
                })
                .ToListAsync(cancellationToken);
        }

        public async Task<Guid?> GetMemberIdAsync(
            Guid groupId,
            Guid userId,
            CancellationToken cancellationToken)
        {
            return await _context.GroupMembers
                .Where(x =>
                    x.GroupId == groupId &&
                    x.UserId == userId &&
                    x.IsActive)
                .Select(x => (Guid?)x.Id)
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<Auction?> GetByIdAsync(
            Guid id,
            CancellationToken cancellationToken)
        {
            return await _context.Auctions
                .Include(x => x.Bolis)
                .FirstOrDefaultAsync(
                    x => x.Id == id,
                    cancellationToken);
        }

        public async Task<List<Auction>> GetCurrentAsync(
            IReadOnlyCollection<Guid> groupIds,
            CancellationToken cancellationToken)
        {
            var endedAfter = DateTime.UtcNow.AddHours(-ResultVisibleHours);

            var auctions = await _context.Auctions
                .AsNoTracking()
                .Include(x => x.Bolis)
                    .ThenInclude(x => x.GroupMember)
                    .ThenInclude(x => x.User)
                .Where(x =>
                    groupIds.Contains(x.GroupId) &&
                    (x.EndedAt == null || x.EndedAt > endedAfter))
                .ToListAsync(cancellationToken);

            // A cancelled auction can be started again on the same day,
            // so a group may have more than one here.
            return auctions
                .GroupBy(x => x.GroupId)
                .Select(x => x.MaxBy(a => a.CreatedAt)!)
                .ToList();
        }

        public async Task<bool> HasAuctionAsync(
            Guid groupId,
            DateOnly date,
            CancellationToken cancellationToken)
        {
            return await _context.Auctions
                .AnyAsync(
                    x => x.GroupId == groupId &&
                         x.Status != AuctionStatus.Cancelled &&
                         (x.EndedAt == null ||
                          (x.AuctionDate.Year == date.Year &&
                           x.AuctionDate.Month == date.Month)),
                    cancellationToken);
        }

        public async Task<List<Guid>> GetLiveIdsAsync(
            CancellationToken cancellationToken)
        {
            return await _context.Auctions
                .Where(x => x.Status == AuctionStatus.Live)
                .Select(x => x.Id)
                .ToListAsync(cancellationToken);
        }

        public async Task<Dictionary<Guid, DateTime>> GetRunningCountsAsync(
            CancellationToken cancellationToken)
        {
            return await _context.Auctions
                .Where(x =>
                    x.Status == AuctionStatus.Live &&
                    x.CountStartedAt != null)
                .ToDictionaryAsync(
                    x => x.Id,
                    x => x.CountStartedAt!.Value,
                    cancellationToken);
        }

        public async Task AddAsync(
            Auction auction,
            CancellationToken cancellationToken)
        {
            await _context.Auctions.AddAsync(
                auction,
                cancellationToken);
        }

        public async Task<bool> TrySaveChangesAsync(
            CancellationToken cancellationToken)
        {
            try
            {
                await _context.SaveChangesAsync(cancellationToken);

                return true;
            }
            catch (DbUpdateException exception)
                when (exception is DbUpdateConcurrencyException ||
                      IsDuplicate(exception))
            {
                // Forget the rejected changes, so a later save does not
                // send them again.
                _context.ChangeTracker.Clear();

                return false;
            }
        }

        /// <summary>A unique index refused the row.</summary>
        private static bool IsDuplicate(DbUpdateException exception)
        {
            return exception.InnerException
                is SqlException { Number: 2601 or 2627 };
        }
    }
}
