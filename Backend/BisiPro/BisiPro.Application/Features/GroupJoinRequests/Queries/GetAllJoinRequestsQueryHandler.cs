using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.GroupJoinRequests;
using MediatR;

namespace BisiPro.Application.Features.GroupJoinRequests
    .Queries.GetAllJoinRequests
{
    public class GetAllJoinRequestsQueryHandler
        : IRequestHandler<
            GetAllJoinRequestsQuery,
            ApiResponse<PagedResponse<GroupJoinRequestResponse>>>
    {
        private readonly IGroupJoinRequestRepository
            _groupJoinRequestRepository;

        public GetAllJoinRequestsQueryHandler(
            IGroupJoinRequestRepository groupJoinRequestRepository)
        {
            _groupJoinRequestRepository =
                groupJoinRequestRepository;
        }

        public async Task<
            ApiResponse<PagedResponse<GroupJoinRequestResponse>>>
            Handle(
                GetAllJoinRequestsQuery request,
                CancellationToken cancellationToken)
        {
            var result =
                await _groupJoinRequestRepository.GetAllAsync(
                    request.Filter,
                    cancellationToken);

            return new ApiResponse<
                PagedResponse<GroupJoinRequestResponse>>
            {
                IsSuccess = true,
                Data = result
            };
        }
    }
}