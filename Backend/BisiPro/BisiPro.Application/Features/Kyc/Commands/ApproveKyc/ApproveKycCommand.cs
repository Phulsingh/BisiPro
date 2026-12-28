using BisiPro.Contracts.Common;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Commands.ApproveKyc
{
    public class ApproveKycCommand : IRequest<ApiResponse<bool>>
    {
        public Guid DocumentId { get; }

        public Guid AdminId { get; }

        public ApproveKycCommand(Guid documentId, Guid adminId)
        {
            DocumentId = documentId;
            AdminId = adminId;
        }
    }
}
