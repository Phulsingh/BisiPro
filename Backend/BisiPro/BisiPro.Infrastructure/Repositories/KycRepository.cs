using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Kyc;
using BisiPro.Domain.Entities;
using BisiPro.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BisiPro.Infrastructure.Repositories
{
    public class KycRepository : IKycRepository
    {
        private readonly ApplicationDbContext _context;

        public KycRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<User?> GetUserAsync(
            Guid userId,
            CancellationToken cancellationToken)
        {
            return await _context.Users
                .FirstOrDefaultAsync(
                    x => x.Id == userId,
                    cancellationToken);
        }

        public async Task<KycDocument?> GetByUserIdAsync(
            Guid userId,
            CancellationToken cancellationToken)
        {
            return await _context.KycDocuments
                .FirstOrDefaultAsync(
                    x => x.UserId == userId,
                    cancellationToken);
        }

        public async Task<KycDocument?> GetByIdAsync(
            Guid id,
            CancellationToken cancellationToken)
        {
            return await _context.KycDocuments
                .Include(x => x.User)
                .FirstOrDefaultAsync(
                    x => x.Id == id,
                    cancellationToken);
        }

        public async Task<PagedResponse<KycResponse>> GetAllAsync(
            KycFilter filter,
            CancellationToken cancellationToken)
        {
            var query = _context.KycDocuments
                .AsNoTracking();

            // Status

            if (filter.Status.HasValue)
            {
                query = query.Where(
                    x => x.User.KycStatus == filter.Status.Value);
            }

            // Search

            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var search = filter.Search.Trim();

                query = query.Where(x =>
                    (x.User.FirstName + " " +
                        x.User.LastName).Contains(search) ||
                    x.User.Email.Contains(search) ||
                    x.User.PhoneNumber.Contains(search));
            }

            // Pagination

            var pageNumber = Math.Max(1, filter.PageNumber);

            var pageSize = Math.Clamp(filter.PageSize, 1, 100);

            var totalCount = await query.CountAsync(
                cancellationToken);

            var data = await query
                .OrderByDescending(x => x.SubmittedAt)
                .ThenBy(x => x.Id)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .Select(x => new KycResponse
                {
                    Id = x.Id,
                    UserId = x.UserId,
                    FullName =
                        x.User.FirstName + " " + x.User.LastName,
                    Email = x.User.Email,
                    PhoneNumber = x.User.PhoneNumber,
                    KycStatus = x.User.KycStatus,
                    SubmittedAt = x.SubmittedAt,
                    ReviewedAt = x.ReviewedAt,
                    RejectionReason = x.RejectionReason
                })
                .ToListAsync(cancellationToken);

            return new PagedResponse<KycResponse>
            {
                PageNumber = pageNumber,
                PageSize = pageSize,
                TotalCount = totalCount,
                TotalPages = (int)Math.Ceiling(
                    totalCount / (double)pageSize),
                Data = data
            };
        }

        public async Task AddAsync(
            KycDocument document,
            CancellationToken cancellationToken)
        {
            await _context.KycDocuments.AddAsync(
                document,
                cancellationToken);
        }

        public async Task SaveChangesAsync(
            CancellationToken cancellationToken)
        {
            await _context.SaveChangesAsync(
                cancellationToken);
        }
    }
}
