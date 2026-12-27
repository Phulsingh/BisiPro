using BisiPro.Domain.Enums;

namespace BisiPro.Contracts.DTO_s.GroupJoinRequests
{
    public class GroupJoinRequestFilter
    {
        public int PageNumber { get; set; } = 1;

        public int PageSize { get; set; } = 10;

        public string? Search { get; set; }

        public Guid? GroupId { get; set; }

        public JoinRequestStatus? Status { get; set; }
    }
}