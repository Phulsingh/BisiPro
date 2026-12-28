using BisiPro.Domain.Enums;

namespace BisiPro.Contracts.DTO_s.Kyc
{
    /// <summary>The logged-in user's own KYC state.</summary>
    public class MyKycResponse
    {
        /// <summary>Null until the user has uploaded an image.</summary>
        public Guid? DocumentId { get; set; }

        public KycStatus KycStatus { get; set; }

        public DateTime? SubmittedAt { get; set; }

        public DateTime? ReviewedAt { get; set; }

        public string? RejectionReason { get; set; }
    }
}
