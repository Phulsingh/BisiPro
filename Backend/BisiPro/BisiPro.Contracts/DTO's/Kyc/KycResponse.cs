using BisiPro.Domain.Enums;

namespace BisiPro.Contracts.DTO_s.Kyc
{
    /// <summary>A submitted KYC document as the Admin sees it.</summary>
    public class KycResponse
    {
        public Guid Id { get; set; }

        public Guid UserId { get; set; }

        public string FullName { get; set; } = string.Empty;

        public string Email { get; set; } = string.Empty;

        public string PhoneNumber { get; set; } = string.Empty;

        public KycStatus KycStatus { get; set; }

        public DateTime SubmittedAt { get; set; }

        public DateTime? ReviewedAt { get; set; }

        public string? RejectionReason { get; set; }
    }
}
