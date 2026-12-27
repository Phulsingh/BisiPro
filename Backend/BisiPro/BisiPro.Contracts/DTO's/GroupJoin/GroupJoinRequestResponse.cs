using BisiPro.Domain.Enums;

namespace BisiPro.Contracts.DTO_s.GroupJoinRequests
{
    public class GroupJoinRequestResponse
    {
        public Guid Id { get; set; }

        // Group Information
        public Guid GroupId { get; set; }

        public string GroupName { get; set; } = string.Empty;

        // User Information
        public Guid UserId { get; set; }

        public string FullName { get; set; } = string.Empty;

        public string Email { get; set; } = string.Empty;

        public string PhoneNumber { get; set; } = string.Empty;

        public KycStatus KycStatus { get; set; }

        public bool IsUserActive { get; set; }

        // Request Information
        public JoinRequestStatus JoinRequestStatus { get; set; }

        public DateTime RequestedAt { get; set; }

        public DateTime? ReviewedAt { get; set; }

        public Guid? ReviewedBy { get; set; }

        public string? RejectionReason { get; set; }
    }
}