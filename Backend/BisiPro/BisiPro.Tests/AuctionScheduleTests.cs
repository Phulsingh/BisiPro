using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using BisiPro.Domain.Services;

namespace BisiPro.Tests
{
    public class AuctionScheduleTests
    {
        private static Group CreateGroup(
            string startDate = "2027-01-05",
            int? auctionDay = 10,
            int months = 12,
            BisiType type = BisiType.Auction)
        {
            return new Group
            {
                GroupName = "Test",
                BisiType = type,
                StartDate = DateOnly.Parse(startDate),
                AuctionDay = auctionDay,
                DurationInMonths = months
            };
        }

        private static ScheduledAuction? GetNext(Group group, string today)
        {
            return AuctionSchedule.GetNext(group, DateOnly.Parse(today));
        }

        [Theory]
        // Before the group starts, the first auction is shown
        [InlineData("2026-12-01", 1, "2027-01-10")]
        // On the auction day itself
        [InlineData("2027-01-10", 1, "2027-01-10")]
        // The day after, it moves to the next month
        [InlineData("2027-01-11", 2, "2027-02-10")]
        // The last cycle
        [InlineData("2027-12-10", 12, "2027-12-10")]
        public void Finds_the_next_auction(
            string today,
            int cycle,
            string date)
        {
            Assert.Equal(
                new ScheduledAuction(cycle, DateOnly.Parse(date)),
                GetNext(CreateGroup(), today));
        }

        [Fact]
        public void First_auction_is_never_before_the_start_date()
        {
            var group = CreateGroup(startDate: "2027-01-15");

            Assert.Equal(
                new ScheduledAuction(1, new DateOnly(2027, 2, 10)),
                GetNext(group, "2027-01-01"));
        }

        [Theory]
        [InlineData("2027-02-01", 2, "2027-02-28")]
        [InlineData("2027-04-30", 4, "2027-04-30")]
        [InlineData("2027-05-01", 5, "2027-05-31")]
        public void Day_31_is_the_last_day_of_a_shorter_month(
            string today,
            int cycle,
            string date)
        {
            Assert.Equal(
                new ScheduledAuction(cycle, DateOnly.Parse(date)),
                GetNext(CreateGroup(auctionDay: 31), today));
        }

        [Fact]
        public void No_auction_after_the_last_cycle()
        {
            Assert.Null(GetNext(CreateGroup(), "2027-12-11"));
        }

        [Theory]
        [InlineData(BisiType.FixedRotation)]
        [InlineData(BisiType.LuckyDraw)]
        [InlineData(BisiType.ManualSelection)]
        public void Other_group_types_have_no_auction(BisiType type)
        {
            Assert.Null(GetNext(CreateGroup(type: type), "2027-01-10"));
        }

        [Theory]
        // 6:29 PM UTC is 11:59 PM in India
        [InlineData("2027-01-09T18:29:00", "2027-01-09")]
        [InlineData("2027-01-09T18:30:00", "2027-01-10")]
        public void Today_changes_at_midnight_in_India(
            string utcNow,
            string today)
        {
            Assert.Equal(
                DateOnly.Parse(today),
                AuctionSchedule.GetToday(DateTime.Parse(utcNow)));
        }

        [Theory]
        // 6:30 PM in India is 1:00 PM UTC
        [InlineData("2027-01-10T12:00:00", 60)]
        [InlineData("2027-01-10T12:59:00", 1)]
        [InlineData("2027-01-10T13:00:00", 0)]
        [InlineData("2027-01-10T15:00:00", 0)]
        // 12:30 AM in India, when the UTC date is still yesterday
        [InlineData("2027-01-09T19:00:00", 18 * 60)]
        public void Counts_down_to_the_chitti_time(string utcNow, int minutes)
        {
            var group = CreateGroup();
            group.ChittiTime = new TimeOnly(18, 30);

            Assert.Equal(
                TimeSpan.FromMinutes(minutes),
                AuctionSchedule.GetTimeUntilOpen(
                    group,
                    DateTime.Parse(utcNow)));
        }

        [Fact]
        public void A_group_without_a_chitti_time_is_always_open()
        {
            Assert.Equal(
                TimeSpan.Zero,
                AuctionSchedule.GetTimeUntilOpen(
                    CreateGroup(),
                    DateTime.Parse("2027-01-10T00:00:00")));
        }
    }
}
