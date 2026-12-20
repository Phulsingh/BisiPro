using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Dashboard;
using MediatR;

namespace BisiPro.Application.Features.Dashboard.Queries.GetAgentDashboard
{
    public class GetAgentDashboardQueryHandler
        : IRequestHandler<
            GetAgentDashboardQuery,
            ApiResponse<AgentDashboardResponse>>
    {
        private readonly IDashboardRepository _dashboardRepository;

        public GetAgentDashboardQueryHandler(
            IDashboardRepository dashboardRepository)
        {
            _dashboardRepository = dashboardRepository;
        }

        public async Task<ApiResponse<AgentDashboardResponse>> Handle(
            GetAgentDashboardQuery request,
            CancellationToken cancellationToken)
        {
            var dashboard =
                await _dashboardRepository.GetAgentDashboardAsync(
                    request.AgentId,
                    cancellationToken);

            return new ApiResponse<AgentDashboardResponse>
            {
                Data = dashboard,

                IsSuccess = true
            };
        }
    }
}