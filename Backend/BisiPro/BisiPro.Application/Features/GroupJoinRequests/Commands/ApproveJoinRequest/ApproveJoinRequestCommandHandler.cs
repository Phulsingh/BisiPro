using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using MediatR;

namespace BisiPro.Application.Features.GroupJoinRequests
    .Commands.ApproveJoinRequest
{
    public class ApproveJoinRequestCommandHandler
        : IRequestHandler<
            ApproveJoinRequestCommand,
            ApiResponse<bool>>
    {
        private readonly IGroupJoinRequestRepository
            _groupJoinRequestRepository;

        private readonly IGroupMemberRepository
            _groupMemberRepository;

        public ApproveJoinRequestCommandHandler(
            IGroupJoinRequestRepository groupJoinRequestRepository,
            IGroupMemberRepository groupMemberRepository)
        {
            _groupJoinRequestRepository =
                groupJoinRequestRepository;

            _groupMemberRepository =
                groupMemberRepository;
        }

        public async Task<ApiResponse<bool>> Handle(
            ApproveJoinRequestCommand command,
            CancellationToken cancellationToken)
        {
            // 1. Get Join Request

            var joinRequest =
                await _groupJoinRequestRepository.GetByIdAsync(
                    command.RequestId,
                    cancellationToken);

            if (joinRequest == null)
            {
                return Failure("Join request not found.");
            }

            // 2. Validate Request Status

            if (joinRequest.Status != JoinRequestStatus.Pending)
            {
                return Failure(
                    "This join request has already been processed.");
            }

            var user = joinRequest.User;
            var group = joinRequest.Group;

            // 3. Validate User Status

            if (!user.IsActive)
            {
                return Failure("User account is inactive.");
            }

            // 4. Validate KYC Status

            if (user.KycStatus != KycStatus.Completed)
            {
                return Failure(
                    "User must complete KYC verification.");
            }

            // 5. Validate Group Status

            if (!group.IsActive)
            {
                return Failure("Group is inactive.");
            }

            // 6. Check Existing Membership

           var existingMember =
           await _groupMemberRepository.GetByGroupAndUserAsync(
           group.Id,
           user.Id,
           cancellationToken);

            if (existingMember != null)
            {
                return Failure(
                    "User is already a member of this group.");
            }

            // 7. Validate Group Capacity

            var currentMemberCount =
                await _groupMemberRepository.GetActiveMemberCountAsync(
                    group.Id,
                    cancellationToken);

            if (group.TotalMembers <= 0 ||
                currentMemberCount >= group.TotalMembers)
            {
                return Failure(
                    "Group has reached its maximum capacity.");
            }

            // 8. Payable Amount
            // Every member pays the full monthly amount of the group

            var payableAmount = group.MonthlyAmount;

            // 9. Create Group Member

            var groupMember = new GroupMember
            {
                Id = Guid.NewGuid(),

                GroupId = group.Id,

                UserId = user.Id,

                PayableAmount = payableAmount,

                JoinedDate = DateOnly.FromDateTime(
                    DateTime.UtcNow),

                IsActive = true,

                CreatedAt = DateTime.UtcNow,

                CreatedBy = command.AdminId
            };

            await _groupMemberRepository.AddAsync(
                groupMember,
                cancellationToken);

            // 10. Update Join Request

            joinRequest.Status =
                JoinRequestStatus.Approved;

            joinRequest.ReviewedAt =
                DateTime.UtcNow;

            joinRequest.ReviewedBy =
                command.AdminId;

            joinRequest.UpdatedAt =
                DateTime.UtcNow;

            joinRequest.UpdatedBy =
                command.AdminId;

            joinRequest.RejectionReason = null;

            // 11. Save Changes

            await _groupJoinRequestRepository.SaveChangesAsync(
                cancellationToken);

            // 12. Return Response

            return new ApiResponse<bool>
            {
                IsSuccess = true,
                Data = true
            };
        }

        private static ApiResponse<bool> Failure(
            string message)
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