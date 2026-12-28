using BisiPro.Contracts.Common;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Queries.GetKycImage
{
    public class GetKycImageQuery : IRequest<ApiResponse<KycImageFile>>
    {
        public Guid DocumentId { get; }

        public Guid RequesterId { get; }

        public bool IsAdmin { get; }

        public GetKycImageQuery(
            Guid documentId,
            Guid requesterId,
            bool isAdmin)
        {
            DocumentId = documentId;
            RequesterId = requesterId;
            IsAdmin = isAdmin;
        }
    }

    public record KycImageFile(Stream Content, string ContentType);
}
