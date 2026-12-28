using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Kyc;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Queries.GetMyKyc
{
    public class GetMyKycQueryHandler
        : IRequestHandler<GetMyKycQuery, ApiResponse<MyKycResponse>>
    {
        private readonly IKycRepository _kycRepository;

        public GetMyKycQueryHandler(IKycRepository kycRepository)
        {
            _kycRepository = kycRepository;
        }

        public async Task<ApiResponse<MyKycResponse>> Handle(
            GetMyKycQuery query,
            CancellationToken cancellationToken)
        {
            var user = await _kycRepository.GetUserAsync(
                query.UserId,
                cancellationToken);

            if (user == null)
            {
                return new ApiResponse<MyKycResponse>
                {
                    IsSuccess = false,
                    Error = "User not found."
                };
            }

            var document = await _kycRepository.GetByUserIdAsync(
                query.UserId,
                cancellationToken);

            return new ApiResponse<MyKycResponse>
            {
                IsSuccess = true,
                Data = new MyKycResponse
                {
                    DocumentId = document?.Id,
                    KycStatus = user.KycStatus,
                    SubmittedAt = document?.SubmittedAt,
                    ReviewedAt = document?.ReviewedAt,
                    RejectionReason = document?.RejectionReason
                }
            };
        }
    }
}
