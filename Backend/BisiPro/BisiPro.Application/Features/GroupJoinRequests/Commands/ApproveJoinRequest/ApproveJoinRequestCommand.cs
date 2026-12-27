using BisiPro.Contracts.Common;
using MediatR;

namespace BisiPro.Application.Features.GroupJoinRequests
    .Commands.ApproveJoinRequest
{
    public class ApproveJoinRequestCommand
        : IRequest<ApiResponse<bool>>
    {
        public Guid RequestId { get; }

        public Guid AdminId { get; }

        public ApproveJoinRequestCommand(
            Guid requestId,
            Guid adminId)
        {
            RequestId = requestId;
            AdminId = adminId;
        }
    }
}