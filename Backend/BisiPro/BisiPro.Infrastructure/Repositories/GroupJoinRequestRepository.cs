using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.GroupJoinRequests;
using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using BisiPro.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BisiPro.Infrastructure.Repositories
{
    public class GroupJoinRequestRepository
        : IGroupJoinRequestRepository
    {
        private readonly ApplicationDbContext _context;

        public GroupJoinRequestRepository(
            ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<bool> HasPendingRequestAsync(
            Guid groupId,
            Guid userId,
            CancellationToken cancellationToken)
        {
            return await _context.GroupJoinRequests
                .AnyAsync(
                    x =>
                        x.GroupId == groupId &&
                        x.UserId == userId &&
                        x.Status == JoinRequestStatus.Pending,
                        cancellationToken);
        }

        public async Task AddAsync(
            GroupJoinRequest request,
            CancellationToken cancellationToken)
        {
            await _context.GroupJoinRequests.AddAsync(
                request,
                cancellationToken);
        }

        public async Task<PagedResponse<GroupJoinRequestResponse>>
        GetAllAsync(
        GroupJoinRequestFilter filter,
        CancellationToken cancellationToken)
        {
            // 1. Base Query

            var query = _context.GroupJoinRequests
                .AsNoTracking()
                .AsQueryable();

            // 2. Filter By Group

            if (filter.GroupId.HasValue)
            {
                query = query.Where(
                    x => x.GroupId == filter.GroupId.Value);
            }

            // 3. Filter By Status

            if (filter.Status.HasValue)
            {
                query = query.Where(
                    x => x.Status == filter.Status.Value);
            }

            // 4. Search

            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var search = filter.Search.Trim();

                query = query.Where(x =>
                    x.User.FirstName.Contains(search) ||
                    x.User.LastName.Contains(search) ||
                    (x.User.FirstName + " " +
                        x.User.LastName).Contains(search) ||
                    x.User.Email.Contains(search) ||
                    x.User.PhoneNumber.Contains(search) ||
                    x.Group.GroupName.Contains(search));
            }

            // 5. Pagination

            var pageNumber = Math.Max(1, filter.PageNumber);

            var pageSize = Math.Clamp(filter.PageSize, 1, 100);

            var totalCount = await query.CountAsync(
                cancellationToken);

            // 6. Get Join Requests

            var data = await query
                .OrderByDescending(x => x.RequestedAt)
                .ThenBy(x => x.Id)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .Select(x => new GroupJoinRequestResponse
                {
                    Id = x.Id,

                    GroupId = x.GroupId,

                    GroupName = x.Group.GroupName,

                    UserId = x.UserId,

                    FullName =
                        x.User.FirstName + " " + x.User.LastName,

                    Email = x.User.Email,

                    PhoneNumber = x.User.PhoneNumber,

                    KycStatus = x.User.KycStatus,

                    IsUserActive = x.User.IsActive,

                    JoinRequestStatus = x.Status,

                    RequestedAt = x.RequestedAt,

                    ReviewedAt = x.ReviewedAt,

                    ReviewedBy = x.ReviewedBy,

                    RejectionReason = x.RejectionReason
                })
                .ToListAsync(cancellationToken);

            // 7. Return Paginated Response

            return new PagedResponse<GroupJoinRequestResponse>
            {
                PageNumber = pageNumber,

                PageSize = pageSize,

                TotalCount = totalCount,

                TotalPages = (int)Math.Ceiling(
                    totalCount / (double)pageSize),

                Data = data
            };
        }
        public async Task<GroupJoinRequest?> GetByIdAsync(
        Guid requestId,
        CancellationToken cancellationToken)
        {
            return await _context.GroupJoinRequests
                .Include(x => x.User)
                .Include(x => x.Group)
                .FirstOrDefaultAsync(
                    x => x.Id == requestId,
                    cancellationToken);
        }


        public async Task SaveChangesAsync(
            CancellationToken cancellationToken)
        {
            await _context.SaveChangesAsync(
                cancellationToken);
        }
    }
}