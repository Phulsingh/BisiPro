using BisiPro.Application.Filters;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Groups;
using BisiPro.Domain.Entities;

namespace BisiPro.Application.Interfaces.Repositories
{
    public interface IGroupMemberRepository
    {

        //Task<PagedResponse<GroupMember>> GetByAgentIdAsync(
        //Guid agentId,
        //GroupMemberFilter filter,
        //CancellationToken cancellationToken);

        Task<GroupMember?> GetByIdAsync(
            Guid id,
            CancellationToken cancellationToken);

        Task<GroupMember?> GetByGroupAndUserAsync(
          Guid groupId,
          Guid userId,
          CancellationToken cancellationToken);

        Task<List<GroupMember>> GetActiveByGroupAsync(
          Guid groupId,
          CancellationToken cancellationToken);

        Task<int> GetActiveMemberCountAsync(
          Guid groupId,
          CancellationToken cancellationToken);

        Task AddAsync(
           GroupMember groupMember,
           CancellationToken cancellationToken);
        // New Method
        Task<PagedResponse<MyGroupResponse>> GetMyGroupsAsync(
            Guid userId,
            MyGroupFilterRequest filter,
            CancellationToken cancellationToken);

        Task SaveChangesAsync(
           CancellationToken cancellationToken);
    }
}
