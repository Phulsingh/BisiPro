using BisiPro.Domain.Base;
using BisiPro.Domain.Enums;
using System.Globalization;

namespace BisiPro.Domain.Entities
{
    /// <summary>
    /// The live auction of one group for one cycle (month). It is created when
    /// the Admin starts it. The count runs for three calls after every boli, and
    /// the highest boli wins when nobody beats it before the count ends.
    ///
    /// The methods below hold the auction rules. The ones that can be refused
    /// return the reason, or null when the change was made.
    /// </summary>
    public class Auction : AuditableEntity
    {
        public const int CallSeconds = 10;
        public const int CallCount = 3;
        public const decimal DefaultMinimumRaise = 500m;

        /// <summary>All three calls together.</summary>
        public static readonly TimeSpan CountDuration =
            TimeSpan.FromSeconds(CallSeconds * CallCount);

        private const string EndedMessage = "The auction has ended.";

        public Guid GroupId { get; set; }

        public int CycleNumber { get; set; }

        public DateOnly AuctionDate { get; set; }

        public AuctionStatus Status { get; set; }

        // Copied when the auction starts, so editing the group later
        // does not change the money of this auction.

        public decimal PotAmount { get; set; }

        public int MemberCount { get; set; }

        public decimal MinimumRaise { get; set; }

        // Clock. Resuming moves the first two forward by the paused time,
        // so the time since them never includes a pause.

        public DateTime ClockStartedAt { get; set; }

        /// <summary>When the current count started. Null before the first boli.</summary>
        public DateTime? CountStartedAt { get; set; }

        public DateTime? PausedAt { get; set; }

        public DateTime? EndedAt { get; set; }

        // Result

        public Guid? WinnerMemberId { get; set; }

        public decimal? WinningAmount { get; set; }

        /// <summary>
        /// Goes up with every change. It stops two changes made at the same
        /// moment from both being saved, and lets a client ignore old updates.
        /// </summary>
        public int Version { get; set; }

        public Group Group { get; set; } = null!;

        public GroupMember? WinnerMember { get; set; }

        public ICollection<AuctionBoli> Bolis { get; set; }
            = new List<AuctionBoli>();

        /// <summary>
        /// Group.MonthlyAmount is what each member pays per month, as the create
        /// group form shows it. This is the only place the pot is calculated.
        /// </summary>
        public static decimal CalculatePot(decimal monthlyAmount, int memberCount)
        {
            return monthlyAmount * memberCount;
        }

        /// <summary>The winner gives up the boli amount.</summary>
        public decimal GetWinnerReceives(decimal boliAmount)
        {
            return PotAmount - boliAmount;
        }

        /// <summary>
        /// The boli is shared equally by every member, in whole rupees.
        /// </summary>
        public decimal GetMemberSaves(decimal boliAmount)
        {
            return Math.Floor(boliAmount / MemberCount);
        }

        public static Auction Start(
            Guid groupId,
            int cycleNumber,
            DateOnly auctionDate,
            decimal potAmount,
            int memberCount,
            Guid startedBy,
            DateTime now)
        {
            return new Auction
            {
                GroupId = groupId,
                CycleNumber = cycleNumber,
                AuctionDate = auctionDate,
                Status = AuctionStatus.Live,
                PotAmount = potAmount,
                MemberCount = memberCount,
                MinimumRaise = DefaultMinimumRaise,
                ClockStartedAt = now,
                Version = 1,
                CreatedAt = now,
                CreatedBy = startedBy
            };
        }

        public AuctionBoli? GetHighestBoli()
        {
            return Bolis.MaxBy(x => x.Amount);
        }

        public decimal GetMinimumBoli()
        {
            return (GetHighestBoli()?.Amount ?? 0) + MinimumRaise;
        }

        /// <summary>Time since the auction started, without paused time.</summary>
        public TimeSpan GetClock(DateTime now)
        {
            return (EndedAt ?? PausedAt ?? now) - ClockStartedAt;
        }

        /// <summary>Time since the last boli, without paused time.</summary>
        public TimeSpan GetCount(DateTime now)
        {
            if (CountStartedAt == null)
            {
                return TimeSpan.Zero;
            }

            var count = (EndedAt ?? PausedAt ?? now) - CountStartedAt.Value;

            return count < CountDuration ? count : CountDuration;
        }

        public string? PlaceBoli(
            Guid memberId,
            decimal amount,
            Guid placedBy,
            DateTime now)
        {
            if (Status != AuctionStatus.Live)
            {
                return "The auction is not running.";
            }

            if (HasCountEnded(now))
            {
                return EndedMessage;
            }

            var highest = GetHighestBoli();

            if (highest?.GroupMemberId == memberId)
            {
                return "This member already has the highest boli.";
            }

            if (amount != decimal.Truncate(amount))
            {
                return "Enter the boli in whole rupees.";
            }

            var minimum = GetMinimumBoli();

            if (amount < minimum)
            {
                return $"Enter {FormatRupees(minimum)} or more.";
            }

            if (amount >= PotAmount)
            {
                return "The boli must be less than the pot of " +
                    $"{FormatRupees(PotAmount)}.";
            }

            // The Id is left empty on purpose. EF Core sees a boli without an Id
            // as new; with an Id it would try to update a row that is not there.
            Bolis.Add(new AuctionBoli
            {
                GroupMemberId = memberId,
                Amount = amount,
                Raise = amount - (highest?.Amount ?? 0),
                PlacedAt = now,
                PlacedAtMs = (long)GetClock(now).TotalMilliseconds,
                PlacedByUserId = placedBy
            });

            // Every boli starts the count again from call 1
            CountStartedAt = now;

            MarkChanged(placedBy, now);

            return null;
        }

        public string? Pause(Guid? pausedBy, DateTime now)
        {
            if (Status != AuctionStatus.Live)
            {
                return "Only a live auction can be paused.";
            }

            if (HasCountEnded(now))
            {
                return EndedMessage;
            }

            Status = AuctionStatus.Paused;
            PausedAt = now;

            MarkChanged(pausedBy, now);

            return null;
        }

        /// <summary>
        /// Nobody could place a boli while the server was down, so the auction
        /// waits for the Admin and its count starts again from call 1.
        /// </summary>
        public void PauseAfterRestart(DateTime now)
        {
            if (CountStartedAt != null)
            {
                CountStartedAt = now;
            }

            Pause(null, now);
        }

        public string? Resume(Guid resumedBy, DateTime now)
        {
            if (Status != AuctionStatus.Paused || PausedAt == null)
            {
                return "Only a paused auction can be resumed.";
            }

            var pausedFor = now - PausedAt.Value;

            ClockStartedAt += pausedFor;
            CountStartedAt += pausedFor;
            PausedAt = null;
            Status = AuctionStatus.Live;

            MarkChanged(resumedBy, now);

            return null;
        }

        public string? Cancel(Guid cancelledBy, DateTime now)
        {
            if (Status != AuctionStatus.Live && Status != AuctionStatus.Paused)
            {
                return "This auction is already finished.";
            }

            if (HasCountEnded(now))
            {
                return EndedMessage;
            }

            Status = AuctionStatus.Cancelled;
            EndedAt = PausedAt ?? now;

            MarkChanged(cancelledBy, now);

            return null;
        }

        /// <summary>
        /// Gives the auction to the highest boli once the count has ended.
        /// </summary>
        /// <returns>False when the count is still running.</returns>
        public bool TryClose(DateTime now)
        {
            var highest = GetHighestBoli();

            if (Status != AuctionStatus.Live ||
                highest == null ||
                !HasCountEnded(now))
            {
                return false;
            }

            Status = AuctionStatus.Sold;
            EndedAt = CountStartedAt + CountDuration;
            WinnerMemberId = highest.GroupMemberId;
            WinningAmount = highest.Amount;

            MarkChanged(null, now);

            return true;
        }

        private bool HasCountEnded(DateTime now)
        {
            return CountStartedAt != null && GetCount(now) >= CountDuration;
        }

        private void MarkChanged(Guid? changedBy, DateTime now)
        {
            Version++;
            UpdatedAt = now;
            UpdatedBy = changedBy;
        }

        private static string FormatRupees(decimal amount)
        {
            return "₹" + amount.ToString(
                "N0",
                CultureInfo.GetCultureInfo("en-IN"));
        }
    }
}
