using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Dashboard;
using MediatR;

namespace BisiPro.Application.Features.Dashboard.Queries.GetUserDashboard
{
    public class GetUserDashboardQuery
        : IRequest<ApiResponse<UserDashboardResponse>>
    {
        public Guid UserId { get; }

        public GetUserDashboardQuery(Guid userId)
        {
            UserId = userId;
        }
    }
}