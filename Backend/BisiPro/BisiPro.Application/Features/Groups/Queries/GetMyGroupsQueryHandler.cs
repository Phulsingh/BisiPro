using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Groups;
using MediatR;

namespace BisiPro.Application.Features.Groups.Queries.GetMyGroups
{
    public class GetMyGroupsQueryHandler
        : IRequestHandler<
            GetMyGroupsQuery,
            ApiResponse<PagedResponse<MyGroupResponse>>>
    {
        private readonly IGroupMemberRepository
            _groupMemberRepository;

        public GetMyGroupsQueryHandler(
            IGroupMemberRepository groupMemberRepository)
        {
            _groupMemberRepository = groupMemberRepository;
        }

        public async Task<
            ApiResponse<PagedResponse<MyGroupResponse>>> Handle(
                GetMyGroupsQuery request,
                CancellationToken cancellationToken)
        {
            var result =
                await _groupMemberRepository.GetMyGroupsAsync(
                    request.UserId,
                    request.Filter,
                    cancellationToken);

            return new ApiResponse<PagedResponse<MyGroupResponse>>
            {
                IsSuccess = true,
                Data = result
            };
        }
    }
}