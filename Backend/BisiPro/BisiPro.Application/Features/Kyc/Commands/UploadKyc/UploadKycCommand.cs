using BisiPro.Contracts.Common;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Commands.UploadKyc
{
    public class UploadKycCommand : IRequest<ApiResponse<bool>>
    {
        public Guid UserId { get; }

        public byte[] Content { get; }

        public UploadKycCommand(Guid userId, byte[] content)
        {
            UserId = userId;
            Content = content;
        }
    }
}
