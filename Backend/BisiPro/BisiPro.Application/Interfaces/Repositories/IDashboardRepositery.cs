using BisiPro.Contracts.DTO_s.Dashboard;
using System;
using System.Collections.Generic;
using System.Text;

namespace BisiPro.Application.Interfaces.Repositories
{
    public interface IDashboardRepository
    {
        Task<AgentDashboardResponse> GetAgentDashboardAsync(
            Guid agentId,
            CancellationToken cancellationToken);
    }
}
