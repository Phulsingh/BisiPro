using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;

namespace BisiPro.Tests
{
    public class AuctionTests
    {
        private static readonly DateTime Start =
            new(2027, 1, 10, 6, 0, 0, DateTimeKind.Utc);

        private static readonly Guid Admin = Guid.NewGuid();
        private static readonly Guid Asha = Guid.NewGuid();
        private static readonly Guid Ravi = Guid.NewGuid();

        // 12 members paying 10,000 each: the same numbers as the sample page
        private readonly Auction _auction = Auction.Start(
            Guid.NewGuid(),
            4,
            new DateOnly(2027, 1, 10),
            Auction.CalculatePot(10_000, 12),
            12,
            Admin,
            Start);

        private static DateTime At(double seconds)
        {
            return Start.AddSeconds(seconds);
        }

        private string? Place(Guid member, decimal amount, double seconds)
        {
            return _auction.PlaceBoli(member, amount, member, At(seconds));
        }

        [Fact]
        public void Highest_boli_wins_after_three_calls()
        {
            Assert.Null(Place(Asha, 5_000, 2));
            Assert.Null(Place(Ravi, 6_000, 10));

            Assert.False(_auction.TryClose(At(39.9)));
            Assert.True(_auction.TryClose(At(40)));

            Assert.Equal(AuctionStatus.Sold, _auction.Status);
            Assert.Equal(Ravi, _auction.WinnerMemberId);
            Assert.Equal(6_000, _auction.WinningAmount);
            Assert.Equal(114_000, _auction.GetWinnerReceives(6_000));
            Assert.Equal(500, _auction.GetMemberSaves(6_000));
        }

        [Fact]
        public void New_boli_starts_the_count_again()
        {
            Place(Asha, 5_000, 0);
            Place(Ravi, 6_000, 29);

            Assert.Equal(TimeSpan.Zero, _auction.GetCount(At(29)));
            Assert.False(_auction.TryClose(At(58)));
            Assert.True(_auction.TryClose(At(59)));
        }

        [Fact]
        public void Late_boli_is_refused_even_before_the_auction_is_closed()
        {
            Place(Asha, 5_000, 0);

            Assert.Equal("The auction has ended.", Place(Ravi, 9_000, 30));
            Assert.Single(_auction.Bolis);
        }

        [Fact]
        public void Auction_without_a_boli_stays_open()
        {
            Assert.False(_auction.TryClose(At(3600)));
            Assert.Equal(AuctionStatus.Live, _auction.Status);
        }

        [Theory]
        [InlineData(499, "Enter ₹500 or more.")]
        [InlineData(-5_000, "Enter ₹500 or more.")]
        [InlineData(500.5, "Enter the boli in whole rupees.")]
        [InlineData(120_000, "The boli must be less than the pot of ₹1,20,000.")]
        public void Wrong_amount_is_refused(double amount, string error)
        {
            Assert.Equal(error, Place(Asha, (decimal)amount, 1));
            Assert.Empty(_auction.Bolis);
        }

        [Fact]
        public void Boli_must_beat_the_highest_by_the_minimum_raise()
        {
            Place(Asha, 5_000, 0);

            Assert.Equal("Enter ₹5,500 or more.", Place(Ravi, 5_499, 1));
            Assert.Null(Place(Ravi, 5_500, 2));
            Assert.Equal(500, _auction.GetHighestBoli()!.Raise);
        }

        [Fact]
        public void Member_cannot_beat_their_own_boli()
        {
            Place(Asha, 5_000, 0);

            Assert.NotNull(Place(Asha, 9_000, 1));
        }

        [Fact]
        public void Paused_time_does_not_count()
        {
            Place(Asha, 5_000, 0);

            Assert.Null(_auction.Pause(Admin, At(12)));
            Assert.NotNull(Place(Ravi, 6_000, 20));
            Assert.False(_auction.TryClose(At(600)));
            Assert.Equal(TimeSpan.FromSeconds(12), _auction.GetCount(At(600)));

            Assert.Null(_auction.Resume(Admin, At(1_000)));
            Assert.Equal(TimeSpan.FromSeconds(12), _auction.GetCount(At(1_000)));
            Assert.Equal(TimeSpan.FromSeconds(12), _auction.GetClock(At(1_000)));

            Assert.False(_auction.TryClose(At(1_017)));
            Assert.True(_auction.TryClose(At(1_018)));
        }

        [Fact]
        public void Restart_pauses_the_auction_and_nobody_wins_meanwhile()
        {
            Place(Asha, 5_000, 0);

            // The server comes back long after the count would have ended
            _auction.PauseAfterRestart(At(500));

            Assert.Equal(AuctionStatus.Paused, _auction.Status);
            Assert.Null(_auction.Resume(Admin, At(600)));
            Assert.Equal(TimeSpan.Zero, _auction.GetCount(At(600)));
            Assert.Null(Place(Ravi, 6_000, 605));
        }

        [Fact]
        public void Cancelled_auction_has_no_winner()
        {
            Place(Asha, 5_000, 0);

            Assert.Null(_auction.Cancel(Admin, At(5)));
            Assert.False(_auction.TryClose(At(100)));
            Assert.Null(_auction.WinnerMemberId);
        }

        [Fact]
        public void Admin_cannot_take_the_auction_from_a_winner()
        {
            Place(Asha, 5_000, 0);

            // The count has ended, but the timer has not closed it yet
            Assert.NotNull(_auction.Cancel(Admin, At(30)));
            Assert.NotNull(_auction.Pause(Admin, At(30)));

            _auction.TryClose(At(30));

            Assert.NotNull(_auction.Cancel(Admin, At(31)));
            Assert.Equal(Asha, _auction.WinnerMemberId);
        }

        [Fact]
        public void Every_change_raises_the_version()
        {
            Assert.Equal(1, _auction.Version);

            Place(Asha, 5_000, 0);
            _auction.Pause(Admin, At(1));
            _auction.Resume(Admin, At(2));
            _auction.TryClose(At(60));

            Assert.Equal(5, _auction.Version);
        }
    }
}
