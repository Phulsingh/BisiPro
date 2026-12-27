using BisiPro.Contracts.Common;
using MediatR;

namespace BisiPro.Application.Features.GroupJoinRequests.Commands.RejectJoinRequest
{
    public class RejectJoinRequestCommand
        : IRequest<ApiResponse<bool>>
    {
        public Guid RequestId { get; }

        public Guid AdminId { get; }

        public string RejectionReason { get; }

        public RejectJoinRequestCommand(
            Guid requestId,
            Guid adminId,
            string rejectionReason)
        {
            RequestId = requestId;
            AdminId = adminId;
            RejectionReason = rejectionReason;
        }
    }
}