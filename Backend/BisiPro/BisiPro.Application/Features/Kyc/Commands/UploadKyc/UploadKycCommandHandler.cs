using BisiPro.Application.Interfaces;
using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using MediatR;

namespace BisiPro.Application.Features.Kyc.Commands.UploadKyc
{
    public class UploadKycCommandHandler
        : IRequestHandler<UploadKycCommand, ApiResponse<bool>>
    {
        private readonly IKycRepository _kycRepository;
        private readonly IKycFileStorage _fileStorage;

        public UploadKycCommandHandler(
            IKycRepository kycRepository,
            IKycFileStorage fileStorage)
        {
            _kycRepository = kycRepository;
            _fileStorage = fileStorage;
        }

        public async Task<ApiResponse<bool>> Handle(
            UploadKycCommand command,
            CancellationToken cancellationToken)
        {
            // 1. Validate Image

            if (command.Content.Length == 0)
            {
                return Failure("Please choose an image to upload.");
            }

            if (command.Content.Length > KycImageRules.MaxSizeInBytes)
            {
                return Failure(KycImageRules.TooLargeMessage);
            }

            if (!KycImageRules.TryDetectType(
                    command.Content,
                    out var contentType,
                    out var extension))
            {
                return Failure("Only JPG and PNG images are allowed.");
            }

            // 2. Get User

            var user = await _kycRepository.GetUserAsync(
                command.UserId,
                cancellationToken);

            if (user == null)
            {
                return Failure("User not found.");
            }

            if (!user.IsActive)
            {
                return Failure("Your account is inactive.");
            }

            // 3. Check Current Status

            var document = await _kycRepository.GetByUserIdAsync(
                command.UserId,
                cancellationToken);

            if (user.KycStatus == KycStatus.Completed)
            {
                return Failure("Your KYC is already verified.");
            }

            if (user.KycStatus == KycStatus.Pending && document != null)
            {
                return Failure("Your KYC is already being reviewed.");
            }

            // 4. Save Image

            var previousFileName = document?.StoredFileName;

            var storedFileName = await _fileStorage.SaveAsync(
                command.Content,
                extension,
                cancellationToken);

            // 5. Save Document And Status

            try
            {
                if (document == null)
                {
                    document = new KycDocument
                    {
                        Id = Guid.NewGuid(),
                        UserId = user.Id
                    };

                    await _kycRepository.AddAsync(
                        document,
                        cancellationToken);
                }

                var currentTime = DateTime.UtcNow;

                document.StoredFileName = storedFileName;
                document.ContentType = contentType;
                document.SubmittedAt = currentTime;
                document.ReviewedAt = null;
                document.ReviewedBy = null;
                document.RejectionReason = null;

                user.KycStatus = KycStatus.Pending;
                user.UpdatedAt = currentTime;
                user.UpdatedBy = user.Id;

                await _kycRepository.SaveChangesAsync(
                    cancellationToken);
            }
            catch
            {
                // Don't leave an identity document behind with no record of it
                _fileStorage.Delete(storedFileName);
                throw;
            }

            // 6. Remove The Image That Was Replaced

            if (previousFileName != null)
            {
                _fileStorage.Delete(previousFileName);
            }

            return new ApiResponse<bool>
            {
                IsSuccess = true,
                Data = true
            };
        }

        private static ApiResponse<bool> Failure(string message)
        {
            return new ApiResponse<bool>
            {
                IsSuccess = false,
                Data = false,
                Error = message
            };
        }
    }
}
