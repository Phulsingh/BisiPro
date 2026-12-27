using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.GroupJoinRequests;
using BisiPro.Domain.Entities;

namespace BisiPro.Application.Interfaces.Repositories
{
    public interface IGroupJoinRequestRepository
    {
        Task<bool> HasPendingRequestAsync(
            Guid groupId,
            Guid userId,
            CancellationToken cancellationToken);

        Task AddAsync(
            GroupJoinRequest request,
            CancellationToken cancellationToken);

        // Get All Join Requests
        Task<PagedResponse<GroupJoinRequestResponse>>
            GetAllAsync(
                GroupJoinRequestFilter filter,
                CancellationToken cancellationToken);

        // Get Individual Join Request
        Task<GroupJoinRequest?> GetByIdAsync(
            Guid requestId,
            CancellationToken cancellationToken);

        Task SaveChangesAsync(
            CancellationToken cancellationToken);
    }
}