using BisiPro.Application.Interfaces;
using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Queries.GetKycImage
{
    public class GetKycImageQueryHandler
        : IRequestHandler<GetKycImageQuery, ApiResponse<KycImageFile>>
    {
        private readonly IKycRepository _kycRepository;
        private readonly IKycFileStorage _fileStorage;

        public GetKycImageQueryHandler(
            IKycRepository kycRepository,
            IKycFileStorage fileStorage)
        {
            _kycRepository = kycRepository;
            _fileStorage = fileStorage;
        }

        public async Task<ApiResponse<KycImageFile>> Handle(
            GetKycImageQuery query,
            CancellationToken cancellationToken)
        {
            var document = await _kycRepository.GetByIdAsync(
                query.DocumentId,
                cancellationToken);

            // Only an Admin or the owner may see the image. Everyone else gets
            // the same answer as for a document that does not exist.
            if (document == null ||
                (!query.IsAdmin && document.UserId != query.RequesterId))
            {
                return NotFound();
            }

            var content = _fileStorage.OpenRead(document.StoredFileName);

            if (content == null)
            {
                return NotFound();
            }

            return new ApiResponse<KycImageFile>
            {
                IsSuccess = true,
                Data = new KycImageFile(content, document.ContentType)
            };
        }

        private static ApiResponse<KycImageFile> NotFound()
        {
            return new ApiResponse<KycImageFile>
            {
                IsSuccess = false,
                Error = "KYC image not found."
            };
        }
    }
}
