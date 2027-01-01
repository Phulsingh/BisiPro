using BisiPro.Application.Interfaces;
using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.DTO_s.Auctions;
using BisiPro.Domain.Entities;
using BisiPro.Domain.Enums;
using BisiPro.Domain.Services;

namespace BisiPro.Application.Features.Auctions
{
    /// <summary>
    /// Builds the auction state of a group for the API and for SignalR, so both
    /// always show the same thing.
    /// </summary>
    public class AuctionStateService
    {
        private readonly IGroupRepository _groupRepository;
        private readonly IAuctionRepository _auctionRepository;
        private readonly IAuctionNotifier _auctionNotifier;

        public AuctionStateService(
            IGroupRepository groupRepository,
            IAuctionRepository auctionRepository,
            IAuctionNotifier auctionNotifier)
        {
            _groupRepository = groupRepository;
            _auctionRepository = auctionRepository;
            _auctionNotifier = auctionNotifier;
        }

        /// <summary>
        /// Sends the new state to everyone watching the group. Call it after
        /// saving. It takes no cancellation token on purpose: the change is
        /// already saved, so the others must hear about it even when the user who
        /// made it has closed the page.
        /// </summary>
        public async Task PublishAsync(Guid groupId)
        {
            var group = await _groupRepository.GetDetailsByIdAsync(
                groupId,
                CancellationToken.None);

            if (group == null)
            {
                return;
            }

            var state = await GetAsync(group, CancellationToken.None);

            await _auctionNotifier.AuctionChangedAsync(state);
        }

        public async Task<AuctionStateResponse> GetAsync(
            Group group,
            CancellationToken cancellationToken)
        {
            // 1. Load Data

            var members = await _auctionRepository.GetMembersAsync(
                group.Id,
                cancellationToken);

            var auctions = await _auctionRepository.GetCurrentAsync(
                [group.Id],
                cancellationToken);

            var auction = auctions.FirstOrDefault();

            var now = DateTime.UtcNow;

            var today = AuctionSchedule.GetToday(now);

            var next = AuctionSchedule.GetNext(group, today);

            var isDue =
                group.IsActive &&
                next?.Date == today &&
                !await _auctionRepository.HasAuctionAsync(
                    group.Id,
                    today,
                    cancellationToken);

            var opensIn = AuctionSchedule.GetTimeUntilOpen(group, now);

            var isOpen = opensIn == TimeSpan.Zero;

            // 2. Group And Schedule

            var memberCount = auction?.MemberCount ?? members.Count;

            var state = new AuctionStateResponse
            {
                GroupId = group.Id,
                GroupName = group.GroupName,
                Status = AuctionStatus.Scheduled,
                Cycle = next?.Cycle ?? group.DurationInMonths,
                TotalCycles = group.DurationInMonths,
                AuctionDate = next?.Date,
                ChittiTime = group.ChittiTime,
                CanStart = isDue && isOpen,
                OpensInMs = isDue && !isOpen
                    ? (long)opensIn.TotalMilliseconds
                    : null,
                MonthlyAmount = group.MonthlyAmount,
                MemberCount = memberCount,
                PotAmount = Auction.CalculatePot(
                    group.MonthlyAmount,
                    memberCount),
                MinimumRaise = Auction.DefaultMinimumRaise,
                MinimumBoli = Auction.DefaultMinimumRaise,
                CallSeconds = Auction.CallSeconds,
                CallCount = Auction.CallCount,
                Members = members
            };

            if (auction == null)
            {
                return state;
            }

            // 3. Started Auction

            var highest = auction.GetHighestBoli();

            state.AuctionId = auction.Id;
            state.Status = auction.Status;
            state.Version = auction.Version;
            state.Cycle = auction.CycleNumber;
            state.AuctionDate = auction.AuctionDate;
            state.PotAmount = auction.PotAmount;
            // The group may have been edited after the auction started
            state.MonthlyAmount = auction.PotAmount / auction.MemberCount;
            state.MinimumRaise = auction.MinimumRaise;
            state.MinimumBoli = auction.GetMinimumBoli();
            state.ClockMs = (long)auction.GetClock(now).TotalMilliseconds;
            state.SinceLastBoliMs =
                (long)auction.GetCount(now).TotalMilliseconds;
            state.WinnerMemberId = auction.WinnerMemberId;

            if (highest != null)
            {
                state.WinnerReceives =
                    auction.GetWinnerReceives(highest.Amount);
                state.MemberSaves =
                    auction.GetMemberSaves(highest.Amount);
            }

            state.Bolis = auction.Bolis
                .OrderByDescending(x => x.Amount)
                .Select(x => new AuctionBoliResponse
                {
                    Id = x.Id,
                    MemberId = x.GroupMemberId,
                    MemberName =
                        x.GroupMember.User.FirstName + " " +
                        x.GroupMember.User.LastName,
                    Amount = x.Amount,
                    Raise = x.Raise,
                    PlacedAtMs = x.PlacedAtMs
                })
                .ToList();

            return state;
        }
    }
}
