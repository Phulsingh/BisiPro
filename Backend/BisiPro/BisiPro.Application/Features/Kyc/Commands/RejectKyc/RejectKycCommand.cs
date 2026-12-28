using BisiPro.Contracts.Common;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Commands.RejectKyc
{
    public class RejectKycCommand : IRequest<ApiResponse<bool>>
    {
        public Guid DocumentId { get; }

        public Guid AdminId { get; }

        public string RejectionReason { get; }

        public RejectKycCommand(
            Guid documentId,
            Guid adminId,
            string rejectionReason)
        {
            DocumentId = documentId;
            AdminId = adminId;
            RejectionReason = rejectionReason;
        }
    }
}
