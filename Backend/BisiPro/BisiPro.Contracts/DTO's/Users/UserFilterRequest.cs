namespace BisiPro.Contracts.DTO_s.Users
{
    public class UserFilterRequest
    {
        public int PageNumber { get; set; } = 1;
        public int PageSize { get; set; } = 10;
        public string? Search { get; set; }
        public bool? IsActive { get; set; }
        public string Role { get; set; } = "Users";
    }
}
