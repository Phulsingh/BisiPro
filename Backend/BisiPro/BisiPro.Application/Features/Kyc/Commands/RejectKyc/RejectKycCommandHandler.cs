using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Commands.RejectKyc
{
    public class RejectKycCommandHandler
        : IRequestHandler<RejectKycCommand, ApiResponse<bool>>
    {
        private const int MaxReasonLength = 500;

        private readonly IKycRepository _kycRepository;
        private readonly IActivityLogRepository _activityLogRepository;

        public RejectKycCommandHandler(
            IKycRepository kycRepository,
            IActivityLogRepository activityLogRepository)
        {
            _kycRepository = kycRepository;
            _activityLogRepository = activityLogRepository;
        }

        public async Task<ApiResponse<bool>> Handle(
            RejectKycCommand command,
            CancellationToken cancellationToken)
        {
            // 1. Validate Rejection Reason

            var reason = command.RejectionReason?.Trim();

            if (string.IsNullOrEmpty(reason))
            {
                return Failure("Rejection reason is required.");
            }

            if (reason.Length > MaxReasonLength)
            {
                return Failure(
                    $"Rejection reason must be {MaxReasonLength} characters or fewer.");
            }

            // 2. Get Document With User

            var document = await _kycRepository.GetByIdAsync(
                command.DocumentId,
                cancellationToken);

            if (document == null)
            {
                return Failure("KYC document not found.");
            }

            var user = document.User;

            // 3. Validate Status

            if (user.KycStatus != KycStatus.Pending)
            {
                return Failure("This KYC has already been reviewed.");
            }

            // 4. Update Status

            var currentTime = DateTime.UtcNow;

            user.KycStatus = KycStatus.Rejected;
            user.UpdatedAt = currentTime;
            user.UpdatedBy = command.AdminId;

            document.ReviewedAt = currentTime;
            document.ReviewedBy = command.AdminId;
            document.RejectionReason = reason;

            // 5. Activity Log (saved in the same transaction)

            await _activityLogRepository.AddAsync(
                new ActivityLog
                {
                    ActivityType = ActivityType.KycRejected,
                    Message =
                        $"{user.FirstName} {user.LastName}'s KYC was rejected.",
                    UserId = user.Id,
                    CreatedAt = currentTime
                },
                cancellationToken);

            await _kycRepository.SaveChangesAsync(
                cancellationToken);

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
