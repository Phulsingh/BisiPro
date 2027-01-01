using BisiPro.Application.Filters;
using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Groups;
using BisiPro.Domain.Entities;
using BisiPro.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BisiPro.Infrastructure.Repositories
{
    public  class GroupMemberRepository : IGroupMemberRepository
    {
        private readonly ApplicationDbContext _context;

        public GroupMemberRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task AddAsync(GroupMember groupMember, CancellationToken cancellation)
        {   
            await _context.GroupMembers.AddAsync(groupMember, cancellation);
        }

        public async Task<GroupMember?> GetByGroupAndUserAsync(
     Guid groupId,
     Guid userId,
     CancellationToken cancellationToken)
        {
            return await _context.GroupMembers
                .FirstOrDefaultAsync(
                    x => x.GroupId == groupId &&
                         x.UserId == userId,
                    cancellationToken);
        }

        public async Task<List<GroupMember>> GetActiveByGroupAsync(
            Guid groupId,
            CancellationToken cancellationToken)
        {
            return await _context.GroupMembers
                .Where(x => x.GroupId == groupId && x.IsActive)
                .ToListAsync(cancellationToken);
        }

        public async Task<int> GetActiveMemberCountAsync(
            Guid id, CancellationToken cancellationToken)
        {
            return await _context.GroupMembers
                    .CountAsync(x => x.GroupId == id && x.IsActive, cancellationToken);
        }

        public async Task<GroupMember?> GetByIdAsync(Guid id, CancellationToken cancellationToken)
        {
            return await _context.GroupMembers
                .AsNoTracking()
                .Include(x => x.User)
                .Include(x => x.Group)
                .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        }


        public async Task<PagedResponse<MyGroupResponse>> GetMyGroupsAsync(
        Guid userId,
        MyGroupFilterRequest filter,
        CancellationToken cancellationToken)
        {
            // 1. Get Only Logged-in User Memberships

            var query = _context.GroupMembers
                .AsNoTracking()
                .Where(x => x.UserId == userId);

            // 2. Search Filter

            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var search = filter.Search.Trim();

                query = query.Where(x =>
                    x.Group.GroupName.Contains(search));
            }

            // 3. Active / Inactive Filter

            if (filter.IsActive.HasValue)
            {
                var isActive = filter.IsActive.Value;

                query = query.Where(x =>
                    (x.IsActive && x.Group.IsActive) == isActive);
            }

            // 4. Bisi Type Filter

            if (filter.BisiType.HasValue)
            {
                query = query.Where(x =>
                    x.Group.BisiType == filter.BisiType.Value);
            }

            // 5. Pagination

            var pageNumber = Math.Max(1, filter.PageNumber);

            var pageSize = Math.Clamp(filter.PageSize, 1, 100);

            var totalCount = await query.CountAsync(
                cancellationToken);

            // 6. Get My Groups

            var data = await query
                .OrderByDescending(x => x.JoinedDate)
                .ThenBy(x => x.Id)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .Select(x => new MyGroupResponse
                {
                    GroupMemberId = x.Id,

                    GroupId = x.GroupId,

                    GroupName = x.Group.GroupName,

                    Description = x.Group.Description,

                    BisiType = x.Group.BisiType,

                    MonthlyAmount = x.Group.MonthlyAmount,

                    PayableAmount = x.PayableAmount,

                    TotalMembers = x.Group.TotalMembers,

                    JoinedMembers = x.Group.Members
                        .Count(m => m.IsActive),

                    DurationInMonths = x.Group.DurationInMonths,

                    CollectionDay = x.Group.CollectionDay,

                    AuctionDay = x.Group.AuctionDay,

                    ChittiTime = x.Group.ChittiTime,

                    StartDate = x.Group.StartDate,

                    EndDate = x.Group.EndDate,

                    JoinedDate = x.JoinedDate,

                    ExitDate = x.ExitDate,

                    IsGroupActive = x.Group.IsActive,

                    IsMembershipActive = x.IsActive
                })
                .ToListAsync(cancellationToken);

            // 7. Return Paginated Response

            return new PagedResponse<MyGroupResponse>
            {
                PageNumber = pageNumber,

                PageSize = pageSize,

                TotalCount = totalCount,

                TotalPages = (int)Math.Ceiling(
                    totalCount / (double)pageSize),

                Data = data
            };
        }

        public async Task SaveChangesAsync(
            CancellationToken cancellationToken)
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
