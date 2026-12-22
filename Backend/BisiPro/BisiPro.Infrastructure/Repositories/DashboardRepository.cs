using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.DTO_s.AdminDashboard;
using BisiPro.Contracts.DTO_s.Dashboard;
using BisiPro.Domain.Enums;
using BisiPro.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BisiPro.Infrastructure.Repositories
{
    public class DashboardRepository : IDashboardRepository
    {
        private readonly ApplicationDbContext _context;


        public DashboardRepository(
            ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<AgentDashboardResponse> GetAgentDashboardAsync(
            Guid agentId,
            CancellationToken cancellationToken)
        {
            // =====================================
            // 1. GET ASSIGNED GROUP IDS
            // =====================================

            var assignedGroupIds = _context.GroupAgents
                .AsNoTracking()
                .Where(x => x.AgentId == agentId)
                .Select(x => x.GroupId);

            // =====================================
            // 2. GET ASSIGNED GROUPS
            // =====================================

            var groupsQuery = _context.Groups
                .AsNoTracking()
                .Where(x => assignedGroupIds.Contains(x.Id));

            var totalAssignedGroups = await groupsQuery
                .CountAsync(cancellationToken);

            var activeGroups = await groupsQuery
                .CountAsync(
                    x => x.IsActive,
                    cancellationToken);

            var inactiveGroups =
                totalAssignedGroups - activeGroups;

            // =====================================
            // 3. GET GROUP MEMBERS
            // =====================================

            var membersQuery = _context.GroupMembers
                .AsNoTracking()
                .Where(x =>
                    assignedGroupIds.Contains(x.GroupId));

            // Count unique users
            var totalMembers = await membersQuery
                .Select(x => x.UserId)
                .Distinct()
                .CountAsync(cancellationToken);

            // Count unique active members
            var activeMembers = await membersQuery
                .Where(x => x.IsActive)
                .Select(x => x.UserId)
                .Distinct()
                .CountAsync(cancellationToken);

            var inactiveMembers =
                totalMembers - activeMembers;

            // =====================================
            // 4. GET JOIN REQUEST STATISTICS
            // =====================================

            var joinRequestsQuery = _context.GroupJoinRequests
                .AsNoTracking()
                .Where(x =>
                    assignedGroupIds.Contains(x.GroupId));

            var pendingJoinRequests = await joinRequestsQuery
                .CountAsync(
                    x => x.Status == JoinRequestStatus.Pending,
                    cancellationToken);

            var approvedJoinRequests = await joinRequestsQuery
                .CountAsync(
                    x => x.Status == JoinRequestStatus.Approved,
                    cancellationToken);

            var rejectedJoinRequests = await joinRequestsQuery
                .CountAsync(
                    x => x.Status == JoinRequestStatus.Rejected,
                    cancellationToken);

            // =====================================
            // 5. GET ASSIGNED GROUP SUMMARIES
            // =====================================

            var assignedGroups = await groupsQuery
                .OrderByDescending(x => x.CreatedAt)
                .ThenBy(x => x.Id)
                .Select(x => new AgentGroupSummaryResponse
                {
                    GroupId = x.Id,

                    GroupName = x.GroupName,

                    BisiType = x.BisiType,

                    MonthlyAmount = x.MonthlyAmount,

                    TotalMembers = x.TotalMembers,

                    JoinedMembers = x.Members
                        .Count(m => m.IsActive),

                    CollectionDay = x.CollectionDay,

                    StartDate = x.StartDate,

                    EndDate = x.EndDate,

                    IsActive = x.IsActive
                })
                .ToListAsync(cancellationToken);

            // Calculate available slots and occupancy
            foreach (var group in assignedGroups)
            {
                group.AvailableSlots = Math.Max(
                    0,
                    group.TotalMembers - group.JoinedMembers);

                group.OccupancyPercentage =
                    group.TotalMembers > 0
                    ? Math.Round(
                        (decimal)group.JoinedMembers /
                        group.TotalMembers * 100,
                        2)
                    : 0;
            }

            // =====================================
            // 6. GET RECENT ACTIVITIES
            // =====================================

            var recentActivities = await _context.ActivityLogs
                .AsNoTracking()
                .Where(x =>
                    x.GroupId.HasValue &&
                    assignedGroupIds.Contains(x.GroupId.Value))
                .OrderByDescending(x => x.CreatedAt)
                .ThenBy(x => x.Id)
                .Take(10)
                .Select(x => new RecentActivityResponse
                {
                    Id = x.Id,

                    ActivityType = x.ActivityType,

                    Message = x.Message,

                    UserId = x.UserId,

                    GroupId = x.GroupId,

                    CreatedAt = x.CreatedAt
                })
                .ToListAsync(cancellationToken);

            // =====================================
            // 7. RETURN DASHBOARD RESPONSE
            // =====================================

            return new AgentDashboardResponse
            {
                TotalAssignedGroups = totalAssignedGroups,

                ActiveGroups = activeGroups,

                InactiveGroups = inactiveGroups,

                TotalMembers = totalMembers,

                ActiveMembers = activeMembers,

                InactiveMembers = inactiveMembers,

                PendingJoinRequests = pendingJoinRequests,

                ApprovedJoinRequests = approvedJoinRequests,

                RejectedJoinRequests = rejectedJoinRequests,

                AssignedGroups = assignedGroups,

                RecentActivities = recentActivities
            };
        }

        public async Task<UserDashboardResponse> GetUserDashboardAsync(
         Guid userId,
         CancellationToken cancellationToken)
        {
            // =====================================
            // 1. GET USER INFORMATION
            // =====================================

            var user = await _context.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    x => x.Id == userId && x.IsActive,
                    cancellationToken);

            if (user == null)
            {
                throw new KeyNotFoundException("User not found.");
            }

            // =====================================
            // 2. GET USER GROUP MEMBERSHIPS
            // =====================================

            var membershipsQuery = _context.GroupMembers
                .AsNoTracking()
                .Where(x => x.UserId == userId);

            // Total joined groups
            var totalJoinedGroups = await membershipsQuery
                .Select(x => x.GroupId)
                .Distinct()
                .CountAsync(cancellationToken);

            // Active group memberships
            var activeMembershipsQuery = membershipsQuery
                .Where(x =>
                    x.IsActive &&
                    x.Group.IsActive);

            // Active groups
            var activeGroups = await activeMembershipsQuery
                .Select(x => x.GroupId)
                .Distinct()
                .CountAsync(cancellationToken);

            // Inactive groups
            var inactiveGroups =
                totalJoinedGroups - activeGroups;

            // =====================================
            // 3. GET TOTAL MONTHLY CONTRIBUTION
            // =====================================

            var totalMonthlyContribution =
                await activeMembershipsQuery
                    .SumAsync(
                        x => (decimal?)x.PayableAmount,
                        cancellationToken) ?? 0m;

            // =====================================
            // 4. GET JOIN REQUEST STATISTICS
            // =====================================

            var joinRequestsQuery = _context.GroupJoinRequests
                .AsNoTracking()
                .Where(x => x.UserId == userId);

            var pendingJoinRequests = await joinRequestsQuery
                .CountAsync(
                    x => x.Status == JoinRequestStatus.Pending,
                    cancellationToken);

            var approvedJoinRequests = await joinRequestsQuery
                .CountAsync(
                    x => x.Status == JoinRequestStatus.Approved,
                    cancellationToken);

            var rejectedJoinRequests = await joinRequestsQuery
                .CountAsync(
                    x => x.Status == JoinRequestStatus.Rejected,
                    cancellationToken);

            var cancelledJoinRequests = await joinRequestsQuery
                .CountAsync(
                    x => x.Status == JoinRequestStatus.Cancelled,
                    cancellationToken);

            // =====================================
            // 5. GET RECENT USER ACTIVITIES
            // =====================================

            var recentActivities = await _context.ActivityLogs
                .AsNoTracking()
                .Where(x => x.UserId == userId)
                .OrderByDescending(x => x.CreatedAt)
                .ThenBy(x => x.Id)
                .Take(10)
                .Select(x => new RecentActivityResponse
                {
                    Id = x.Id,

                    ActivityType = x.ActivityType,

                    Message = x.Message,

                    UserId = x.UserId,

                    GroupId = x.GroupId,

                    CreatedAt = x.CreatedAt
                })
                .ToListAsync(cancellationToken);

            // =====================================
            // 6. RETURN USER DASHBOARD RESPONSE
            // =====================================

            return new UserDashboardResponse
            {
                UserId = user.Id,

                FullName = $"{user.FirstName} {user.LastName}".Trim(),

                KycStatus = user.KycStatus.ToString(),

                TotalJoinedGroups = totalJoinedGroups,

                ActiveGroups = activeGroups,

                InactiveGroups = inactiveGroups,

                TotalMonthlyContribution = totalMonthlyContribution,

                PendingJoinRequests = pendingJoinRequests,

                ApprovedJoinRequests = approvedJoinRequests,

                RejectedJoinRequests = rejectedJoinRequests,

                CancelledJoinRequests = cancelledJoinRequests,

                RecentActivities = recentActivities
            };
        }
    }
}