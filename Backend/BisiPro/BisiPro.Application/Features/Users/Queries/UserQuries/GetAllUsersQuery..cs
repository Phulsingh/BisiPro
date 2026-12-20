using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Users;
using MediatR;
using System;
using System.Collections.Generic;
using System.Text;

namespace BisiPro.Application.Features.Users.Queries.UserQuries
{
    public class GetAllUsersQuery
     : IRequest<ApiResponse<PagedResponse<UserResponse>>>
    {
        public UserFilterRequest Filter { get; }
        public Guid? AgentId { get; }

        public GetAllUsersQuery(UserFilterRequest filter, Guid? agentId)
        {
            Filter = filter;
            AgentId = agentId;
        }
    }
}
