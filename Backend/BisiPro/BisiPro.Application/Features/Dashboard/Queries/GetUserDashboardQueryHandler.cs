using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Dashboard;
using MediatR;

namespace BisiPro.Application.Features.Dashboard.Queries.GetUserDashboard
{
    public class GetUserDashboardQueryHandler
        : IRequestHandler<
            GetUserDashboardQuery,
            ApiResponse<UserDashboardResponse>>
    {
        private readonly IDashboardRepository _dashboardRepository;

        public GetUserDashboardQueryHandler(
            IDashboardRepository dashboardRepository)
        {
            _dashboardRepository = dashboardRepository;
        }

        public async Task<ApiResponse<UserDashboardResponse>> Handle(
            GetUserDashboardQuery request,
            CancellationToken cancellationToken)
        {
            var dashboard =
                await _dashboardRepository.GetUserDashboardAsync(
                    request.UserId,
                    cancellationToken);

            return new ApiResponse<UserDashboardResponse>
            {
                Data = dashboard,

                IsSuccess = true
            };
        }
    }
}