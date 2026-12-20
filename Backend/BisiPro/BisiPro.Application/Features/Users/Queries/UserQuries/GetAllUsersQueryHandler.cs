using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Users;
using MediatR;

namespace BisiPro.Application.Features.Users.Queries.UserQuries
{
    public class GetAllUsersQueryHandler
        : IRequestHandler<
            GetAllUsersQuery,
            ApiResponse<PagedResponse<UserResponse>>>
    {
        private readonly IUserRepository _userRepository;

        public GetAllUsersQueryHandler(
            IUserRepository userRepository)
        {
            _userRepository = userRepository;
        }

        public async Task<ApiResponse<PagedResponse<UserResponse>>> Handle(
            GetAllUsersQuery request,
            CancellationToken cancellationToken)
        {
            var users = await _userRepository.GetAllUsersAsync(
                request.Filter,
                 request.AgentId,
                cancellationToken);

            return new ApiResponse<PagedResponse<UserResponse>>
            {
                Data = users,
                IsSuccess = true
            };
        }
    }
}