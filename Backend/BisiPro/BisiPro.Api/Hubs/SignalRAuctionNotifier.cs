using BisiPro.Api.BackgroundServices;
using BisiPro.Application.Interfaces;
using BisiPro.Contracts.DTO_s.Auctions;
using Microsoft.AspNetCore.SignalR;

namespace BisiPro.Api.Hubs
{
    public class SignalRAuctionNotifier : IAuctionNotifier
    {
        private readonly IHubContext<AuctionHub, IAuctionClient> _hubContext;
        private readonly AuctionTimerSignal _timerSignal;

        public SignalRAuctionNotifier(
            IHubContext<AuctionHub, IAuctionClient> hubContext,
            AuctionTimerSignal timerSignal)
        {
            _hubContext = hubContext;
            _timerSignal = timerSignal;
        }

        public async Task AuctionChangedAsync(AuctionStateResponse state)
        {
            // The count may have started again, so the timer must look again
            _timerSignal.Notify();

            await _hubContext.Clients
                .Group(AuctionHub.GetRoom(state.GroupId))
                .AuctionChanged(state);
        }
    }
}
