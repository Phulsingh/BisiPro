using BisiPro.Domain.Base;

namespace BisiPro.Domain.Entities
{
    /// <summary>
    /// The KYC image a user submitted. Each user has at most one; uploading
    /// again after a rejection replaces it. The verification status itself
    /// lives only in <see cref="User.KycStatus"/>.
    /// </summary>
    public class KycDocument : BaseEntity
    {
        public Guid UserId { get; set; }

        public string StoredFileName { get; set; } = string.Empty;

        public string ContentType { get; set; } = string.Empty;

        public DateTime SubmittedAt { get; set; }

        public DateTime? ReviewedAt { get; set; }

        public Guid? ReviewedBy { get; set; }

        public string? RejectionReason { get; set; }

        public User User { get; set; } = null!;
    }
}
