using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.GroupJoinRequests;
using MediatR;

namespace BisiPro.Application.Features.GroupJoinRequests
    .Queries.GetAllJoinRequests
{
    public class GetAllJoinRequestsQuery
        : IRequest<ApiResponse<PagedResponse<GroupJoinRequestResponse>>>
    {
        public GroupJoinRequestFilter Filter { get; }

        public GetAllJoinRequestsQuery(
            GroupJoinRequestFilter filter)
        {
            Filter = filter;
        }
    }
}