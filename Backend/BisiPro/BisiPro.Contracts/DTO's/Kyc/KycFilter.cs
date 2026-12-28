using BisiPro.Domain.Enums;

namespace BisiPro.Contracts.DTO_s.Kyc
{
    public class KycFilter
    {
        public int PageNumber { get; set; } = 1;

        public int PageSize { get; set; } = 10;

        public string? Search { get; set; }

        public KycStatus? Status { get; set; }
    }
}
