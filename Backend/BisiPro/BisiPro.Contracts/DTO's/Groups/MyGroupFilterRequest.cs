using BisiPro.Domain.Enums;

namespace BisiPro.Contracts.DTO_s.Groups
{
    public class MyGroupFilterRequest
    {
        public int PageNumber { get; set; } = 1;

        public int PageSize { get; set; } = 10;

        public string? Search { get; set; }

        public bool? IsActive { get; set; }

        public BisiType? BisiType { get; set; }
    }
}