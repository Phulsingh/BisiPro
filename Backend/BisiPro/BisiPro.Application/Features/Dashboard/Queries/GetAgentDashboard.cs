using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Dashboard;
using MediatR;

namespace BisiPro.Application.Features.Dashboard.Queries.GetAgentDashboard
{
    public class GetAgentDashboardQuery
        : IRequest<ApiResponse<AgentDashboardResponse>>
    {
        public Guid AgentId { get; }

        public GetAgentDashboardQuery(Guid agentId)
        {
            AgentId = agentId;
        }
    }
}