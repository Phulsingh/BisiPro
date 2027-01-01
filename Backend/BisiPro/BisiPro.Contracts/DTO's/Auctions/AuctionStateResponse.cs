using BisiPro.Domain.Enums;

namespace BisiPro.Contracts.DTO_s.Auctions
{
    /// <summary>
    /// Everything the live auction page shows. The same object is returned by
    /// the API and sent over SignalR after every change.
    /// </summary>
    public class AuctionStateResponse
    {
        public Guid GroupId { get; set; }

        public string GroupName { get; set; } = string.Empty;

        /// <summary>Null until the Admin starts the auction.</summary>
        public Guid? AuctionId { get; set; }

        public AuctionStatus Status { get; set; }

        /// <summary>
        /// Goes up with every change of the same auction. Ignore an update with
        /// a lower version than the one already shown.
        /// </summary>
        public int Version { get; set; }

        public int Cycle { get; set; }

        public int TotalCycles { get; set; }

        /// <summary>Null when the group has no auction left.</summary>
        public DateOnly? AuctionDate { get; set; }

        /// <summary>When the chitti opens. Null when the group has no time.</summary>
        public TimeOnly? ChittiTime { get; set; }

        /// <summary>
        /// True on the auction day, from the chitti time on, while the auction
        /// can be started.
        /// </summary>
        public bool CanStart { get; set; }

        /// <summary>
        /// On the auction day, how long until the auction can be started. Null
        /// on other days and once the chitti is open.
        /// </summary>
        public long? OpensInMs { get; set; }

        // Money

        public decimal MonthlyAmount { get; set; }

        public int MemberCount { get; set; }

        public decimal PotAmount { get; set; }

        public decimal MinimumRaise { get; set; }

        /// <summary>The lowest amount the next boli can have.</summary>
        public decimal MinimumBoli { get; set; }

        /// <summary>For the highest boli. Null before the first boli.</summary>
        public decimal? WinnerReceives { get; set; }

        /// <summary>For the highest boli. Null before the first boli.</summary>
        public decimal? MemberSaves { get; set; }

        // Clock. Sent as elapsed time and not as dates, so a wrong clock or time
        // zone on the user's device cannot break the countdown.

        public int CallSeconds { get; set; }

        public int CallCount { get; set; }

        public long ClockMs { get; set; }

        public long SinceLastBoliMs { get; set; }

        // People

        /// <summary>
        /// The signed-in user's own member id. Only filled by the API; it is null
        /// in SignalR updates, because those go to the whole group.
        /// </summary>
        public Guid? MyMemberId { get; set; }

        public Guid? WinnerMemberId { get; set; }

        public List<AuctionMemberResponse> Members { get; set; } = new();

        /// <summary>Newest first, so the first one is always the highest.</summary>
        public List<AuctionBoliResponse> Bolis { get; set; } = new();
    }
}
