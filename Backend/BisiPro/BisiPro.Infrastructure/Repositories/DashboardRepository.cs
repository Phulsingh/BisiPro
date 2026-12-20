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
    }
}