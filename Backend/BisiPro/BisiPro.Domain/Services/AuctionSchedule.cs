using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;

namespace BisiPro.Domain.Services
{
    public readonly record struct ScheduledAuction(int Cycle, DateOnly Date);

    /// <summary>
    /// Works out the auction dates of a group from its start date, duration and
    /// auction day. Only groups of type Auction have auction dates.
    /// </summary>
    public static class AuctionSchedule
    {
        // India has one time zone and no daylight saving
        private static readonly TimeSpan IndiaOffset = new(5, 30, 0);

        /// <summary>
        /// Today in India. The UTC date is still yesterday until 5:30 AM.
        /// </summary>
        public static DateOnly GetToday(DateTime utcNow)
        {
            return DateOnly.FromDateTime(utcNow + IndiaOffset);
        }

        /// <summary>
        /// How long until the chitti of the group opens today. Zero once it is
        /// open, and for a group without a time.
        /// </summary>
        public static TimeSpan GetTimeUntilOpen(Group group, DateTime utcNow)
        {
            var now = TimeOnly.FromDateTime(utcNow + IndiaOffset);

            return group.ChittiTime is { } opensAt && opensAt > now
                ? opensAt - now
                : TimeSpan.Zero;
        }

        /// <summary>
        /// The auction on or after the given day, or null when the group has no
        /// auction left. Cycle 1 is the first auction day on or after the start
        /// date, and every month after that is the next cycle.
        /// </summary>
        public static ScheduledAuction? GetNext(Group group, DateOnly today)
        {
            if (group.BisiType != BisiType.Auction ||
                group.AuctionDay is not int auctionDay)
            {
                return null;
            }

            var firstMonth = new DateOnly(
                group.StartDate.Year,
                group.StartDate.Month,
                1);

            if (GetDateInMonth(firstMonth, auctionDay) < group.StartDate)
            {
                firstMonth = firstMonth.AddMonths(1);
            }

            var monthsPassed = Math.Max(
                0,
                (today.Year - firstMonth.Year) * 12 +
                    today.Month - firstMonth.Month);

            var date = GetDateInMonth(
                firstMonth.AddMonths(monthsPassed),
                auctionDay);

            if (date < today)
            {
                monthsPassed++;

                date = GetDateInMonth(
                    firstMonth.AddMonths(monthsPassed),
                    auctionDay);
            }

            return monthsPassed < group.DurationInMonths
                ? new ScheduledAuction(monthsPassed + 1, date)
                : null;
        }

        /// <summary>
        /// Day 31 becomes the last day in a shorter month, so no month is missed.
        /// </summary>
        private static DateOnly GetDateInMonth(DateOnly month, int day)
        {
            var lastDay = DateTime.DaysInMonth(month.Year, month.Month);

            return new DateOnly(month.Year, month.Month, Math.Min(day, lastDay));
        }
    }
}
