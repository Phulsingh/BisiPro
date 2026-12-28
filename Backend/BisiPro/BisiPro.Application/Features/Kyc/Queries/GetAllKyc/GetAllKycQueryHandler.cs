using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Kyc;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Queries.GetAllKyc
{
    public class GetAllKycQueryHandler
        : IRequestHandler<
            GetAllKycQuery,
            ApiResponse<PagedResponse<KycResponse>>>
    {
        private readonly IKycRepository _kycRepository;

        public GetAllKycQueryHandler(IKycRepository kycRepository)
        {
            _kycRepository = kycRepository;
        }

        public async Task<ApiResponse<PagedResponse<KycResponse>>> Handle(
            GetAllKycQuery query,
            CancellationToken cancellationToken)
        {
            var result = await _kycRepository.GetAllAsync(
                query.Filter,
                cancellationToken);

            return new ApiResponse<PagedResponse<KycResponse>>
            {
                IsSuccess = true,
                Data = result
            };
        }
    }
}
