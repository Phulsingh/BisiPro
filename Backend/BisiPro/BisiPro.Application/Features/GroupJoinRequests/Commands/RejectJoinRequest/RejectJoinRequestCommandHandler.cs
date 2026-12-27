using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Domain.Enums;
using MediatR;

namespace BisiPro.Application.Features.GroupJoinRequests.Commands.RejectJoinRequest
{
    public class RejectJoinRequestCommandHandler
        : IRequestHandler<RejectJoinRequestCommand, ApiResponse<bool>>
    {
        private readonly IGroupJoinRequestRepository
            _groupJoinRequestRepository;

        public RejectJoinRequestCommandHandler(
            IGroupJoinRequestRepository groupJoinRequestRepository)
        {
            _groupJoinRequestRepository = groupJoinRequestRepository;
        }

        public async Task<ApiResponse<bool>> Handle(
            RejectJoinRequestCommand command,
            CancellationToken cancellationToken)
        {
            // 1. Validate Rejection Reason

            if (string.IsNullOrWhiteSpace(command.RejectionReason))
            {
                return Failure("Rejection reason is required.");
            }

            // 2. Get Join Request

            var joinRequest =
                await _groupJoinRequestRepository.GetByIdAsync(
                    command.RequestId,
                    cancellationToken);

            if (joinRequest == null)
            {
                return Failure("Join request not found.");
            }

            // 3. Validate Request Status

            if (joinRequest.Status != JoinRequestStatus.Pending)
            {
                return Failure(
                    "This join request has already been processed.");
            }

            // 4. Update Join Request

            var currentTime = DateTime.UtcNow;

            joinRequest.Status = JoinRequestStatus.Rejected;

            joinRequest.RejectionReason =
                command.RejectionReason.Trim();

            joinRequest.ReviewedAt = currentTime;

            joinRequest.ReviewedBy = command.AdminId;

            joinRequest.UpdatedAt = currentTime;

            joinRequest.UpdatedBy = command.AdminId;

            // 5. Save Changes

            await _groupJoinRequestRepository.SaveChangesAsync(
                cancellationToken);

            // 6. Return Success Response

            return new ApiResponse<bool>
            {
                IsSuccess = true,
                Data = true
            };
        }

        private static ApiResponse<bool> Failure(string message)
        {
            return new ApiResponse<bool>
            {
                IsSuccess = false,
                Data = false,
                Error = message
            };
        }
    }
}