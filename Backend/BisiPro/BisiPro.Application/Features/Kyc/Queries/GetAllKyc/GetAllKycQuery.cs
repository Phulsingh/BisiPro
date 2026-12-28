using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Kyc;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Queries.GetAllKyc
{
    public class GetAllKycQuery
        : IRequest<ApiResponse<PagedResponse<KycResponse>>>
    {
        public KycFilter Filter { get; }

        public GetAllKycQuery(KycFilter filter)
        {
            Filter = filter;
        }
    }
}
