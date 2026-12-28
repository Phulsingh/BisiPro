using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Kyc;
using BisiPro.Domain.Entities;

namespace BisiPro.Application.Interfaces.Repositories
{
    public interface IKycRepository
    {
        /// <summary>
        /// Loads the user with change tracking, so updating KycStatus is saved.
        /// (IUserRepository.GetByIdAsync is read-only.)
        /// </summary>
        Task<User?> GetUserAsync(
            Guid userId,
            CancellationToken cancellationToken);

        Task<KycDocument?> GetByUserIdAsync(
            Guid userId,
            CancellationToken cancellationToken);

        /// <summary>Loads the document together with its user.</summary>
        Task<KycDocument?> GetByIdAsync(
            Guid id,
            CancellationToken cancellationToken);

        Task<PagedResponse<KycResponse>> GetAllAsync(
            KycFilter filter,
            CancellationToken cancellationToken);

        Task AddAsync(
            KycDocument document,
            CancellationToken cancellationToken);

        Task SaveChangesAsync(
            CancellationToken cancellationToken);
    }
}
