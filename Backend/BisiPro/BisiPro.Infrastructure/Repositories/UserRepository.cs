using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Groups;
using BisiPro.Contracts.DTO_s.Users;
using BisiPro.Domain.Entities;
using BisiPro.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;


namespace BisiPro.Infrastructure.Repositories
{
    public class UserRepository : IUserRepository
    {
        private readonly ApplicationDbContext _context;

        public UserRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<User?> AddAsync(User user, CancellationToken cancellationToken)
        {
            await _context.Users.AddAsync(user, cancellationToken);
            return user;
        }

    public async Task<PagedResponse<UserResponse>> GetAllUsersAsync(
        UserFilterRequest filter,
        Guid? agentId,
        CancellationToken cancellationToken)
        {
            // 1. Get only users with the "Users" role
            var query = _context.Users
                        .AsNoTracking()
                        .Where(x => x.Role.Name == filter.Role);

            // 2. If logged-in user is an Agent,
            // return only members of assigned groups
            if (agentId.HasValue)
            {
                query = query.Where(x =>
                        x.GroupMemberships.Any(gm =>
                        gm.IsActive &&
                        gm.Group.GroupAgents.Any(ga =>
                        ga.AgentId == agentId.Value)));
            }

            // 2. Search
            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var search = filter.Search.Trim();

                query = query.Where(x =>
                    x.FirstName.Contains(search) ||
                    x.LastName.Contains(search) ||
                    (x.FirstName + " " + x.LastName).Contains(search) ||
                    x.Email.Contains(search) ||
                    x.PhoneNumber.Contains(search));
            }

            // 3. Active / Inactive filter
            if (filter.IsActive.HasValue)
            {
                query = query.Where(x =>
                    x.IsActive == filter.IsActive.Value);
            }

            // 4. Pagination
            var pageNumber = Math.Max(1, filter.PageNumber);
            var pageSize = Math.Clamp(filter.PageSize, 1, 100);

            // 5. Total Count
            var totalCount = await query.CountAsync(
                cancellationToken);

            // 6. Get Users
            var users = await query
                .OrderByDescending(x => x.CreatedAt)
                .ThenBy(x => x.Id)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .Select(x => new UserResponse
                {
                    Id = x.Id,
                    FirstName = x.FirstName,
                    LastName = x.LastName,
                    Email = x.Email,
                    DateOfBirth = x.DateOfBirth.HasValue
                        ? x.DateOfBirth.Value.ToString()
                        : string.Empty,
                    PhoneNumber = x.PhoneNumber,
                    IsActive = x.IsActive,

                    Groups = x.GroupMemberships
                        .Where(gm => gm.IsActive)
                        .Select(gm => new GroupDropdownResponse
                        {
                            Id = gm.GroupId,
                            GroupName = gm.Group.GroupName
                        })
                        .ToList()
                })
                .ToListAsync(cancellationToken);

            // 7. Return PagedResponse
            return new PagedResponse<UserResponse>
            {
                PageNumber = pageNumber,
                PageSize = pageSize,
                TotalCount = totalCount,
                TotalPages = (int)Math.Ceiling(
                    totalCount / (double)pageSize),
                Data = users
            };
        }

        public async Task<bool> ExistsByEmailAsync(string email, CancellationToken cancellationToken)
        {
            return await _context.Users.AnyAsync(x => x.Email == email, cancellationToken);
        }

        public async Task<User?> GetByEmailAsync(string email, CancellationToken cancellationToken
            ) 
        {
            return await _context.Users
                .Include(x => x.Role)
                .FirstOrDefaultAsync(x => x.Email == email, cancellationToken);

        }

        public async Task<User?> GetByIdAsync(Guid id, CancellationToken cancellationToken)
        {
            return await _context.Users
                .AsNoTracking()
                .Include(x => x.GroupMemberships)
                 .ThenInclude(x => x.Group)
                 .FirstOrDefaultAsync(
                    x => x.Id == id,
                    cancellationToken);
        }


        public async Task<PagedResponse<AgentDropdownResponse>>GetAgentsDropdownAsync(
          AgentFilterRequest filter,
          CancellationToken cancellationToken)
        {
            var query = _context.Users
                 .AsNoTracking()
                 .Where(x => x.Role.Name == "Agent" && x.IsActive);

            // Search
            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var search = filter.Search.Trim();

                query = query.Where(x =>
                    (x.FirstName + " " + x.LastName).Contains(search) ||
                    x.Email.Contains(search) ||
                    x.PhoneNumber.Contains(search));
            }

            var totalCount = await query.CountAsync(cancellationToken);

            var data = await query
                .OrderBy(x => x.FirstName)
                .ThenBy(x => x.LastName)
                .Skip((filter.PageNumber - 1) * filter.PageSize)
                .Take(filter.PageSize)
                .Select(x => new AgentDropdownResponse
                {
                    UserId = x.Id,
                    Name = x.FirstName + " " + x.LastName
                })
                .ToListAsync(cancellationToken);

               var totalPages = (int)Math.Ceiling(
                 totalCount / (double)filter.PageSize);

            return new PagedResponse<AgentDropdownResponse>
            {
                Data = data,
                PageNumber = filter.PageNumber,
                PageSize = filter.PageSize,
                TotalCount = totalCount,
                TotalPages = totalPages
            };
        }
        public async Task<List<User>> GetActiveAgentsByIdsAsync(
        IEnumerable<Guid> agentIds,
        CancellationToken cancellationToken)
        {
            var ids = agentIds.ToList();

            return await _context.Users
                .Include(x => x.Role)
                .Where(x =>
                    ids.Contains(x.Id) &&
                    x.IsActive &&
                    x.Role.Name == "Agent")
                .ToListAsync(cancellationToken);
        }
        public Task UpdateAsync(User user, CancellationToken cancellationToken)
        {
            _context.Users.Update(user);
            return Task.CompletedTask;
        }

        public Task DeleteAsync(User user, CancellationToken cancellationToken)
        {
            _context.Users.Remove(user);
            return Task.CompletedTask;
        }

        public async Task SaveChangesAsync(CancellationToken cancellationToken)
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
    }

}
