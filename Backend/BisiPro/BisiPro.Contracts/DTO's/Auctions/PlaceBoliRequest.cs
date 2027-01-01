namespace BisiPro.Contracts.DTO_s.Auctions
{
    public class PlaceBoliRequest
    {
        public decimal Amount { get; set; }

        /// <summary>
        /// Only used when the Admin places a boli for a member. For a user it is
        /// ignored, because their own membership is always used.
        /// </summary>
        public Guid? MemberId { get; set; }
    }
}
