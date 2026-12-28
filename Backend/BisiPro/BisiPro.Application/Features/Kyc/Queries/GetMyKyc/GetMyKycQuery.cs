using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Kyc;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Queries.GetMyKyc
{
    public class GetMyKycQuery : IRequest<ApiResponse<MyKycResponse>>
    {
        public Guid UserId { get; }

        public GetMyKycQuery(Guid userId)
        {
            UserId = userId;
        }
    }
}
