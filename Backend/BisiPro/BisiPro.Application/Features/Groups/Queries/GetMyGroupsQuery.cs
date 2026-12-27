using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Groups;
using MediatR;

namespace BisiPro.Application.Features.Groups.Queries.GetMyGroups
{
    public class GetMyGroupsQuery
        : IRequest<ApiResponse<PagedResponse<MyGroupResponse>>>
    {
        public Guid UserId { get; }

        public MyGroupFilterRequest Filter { get; }

        public GetMyGroupsQuery(
            Guid userId,
            MyGroupFilterRequest filter)
        {
            UserId = userId;
            Filter = filter;
        }
    }
}