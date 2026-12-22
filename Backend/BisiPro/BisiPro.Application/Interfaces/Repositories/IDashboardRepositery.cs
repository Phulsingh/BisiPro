using BisiPro.Contracts.DTO_s.Dashboard;

namespace BisiPro.Application.Interfaces.Repositories
{
    public interface IDashboardRepository
    {
        // Agent Dashboard
        Task<AgentDashboardResponse> GetAgentDashboardAsync(
            Guid agentId,
            CancellationToken cancellationToken);

        // User Dashboard
        Task<UserDashboardResponse> GetUserDashboardAsync(
            Guid userId,
            CancellationToken cancellationToken);
    }
}
