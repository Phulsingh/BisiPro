using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Commands.ApproveKyc
{
    public class ApproveKycCommandHandler
        : IRequestHandler<ApproveKycCommand, ApiResponse<bool>>
    {
        private readonly IKycRepository _kycRepository;
        private readonly IActivityLogRepository _activityLogRepository;

        public ApproveKycCommandHandler(
            IKycRepository kycRepository,
            IActivityLogRepository activityLogRepository)
        {
            _kycRepository = kycRepository;
            _activityLogRepository = activityLogRepository;
        }

        public async Task<ApiResponse<bool>> Handle(
            ApproveKycCommand command,
            CancellationToken cancellationToken)
        {
            // 1. Get Document With User

            var document = await _kycRepository.GetByIdAsync(
                command.DocumentId,
                cancellationToken);

            if (document == null)
            {
                return Failure("KYC document not found.");
            }

            var user = document.User;

            // 2. Validate Status

            if (user.KycStatus != KycStatus.Pending)
            {
                return Failure("This KYC has already been reviewed.");
            }

            // 3. Update Status

            var currentTime = DateTime.UtcNow;

            user.KycStatus = KycStatus.Completed;
            user.UpdatedAt = currentTime;
            user.UpdatedBy = command.AdminId;

            document.ReviewedAt = currentTime;
            document.ReviewedBy = command.AdminId;
            document.RejectionReason = null;

            // 4. Activity Log (saved in the same transaction)

            await _activityLogRepository.AddAsync(
                new ActivityLog
                {
                    ActivityType = ActivityType.KycCompleted,
                    Message =
                        $"{user.FirstName} {user.LastName}'s KYC was approved.",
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
