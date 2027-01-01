using BisiPro.Application.Features.Auctions.Queries.GetAuctionState;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using System.Security.Claims;

namespace BisiPro.Api.Hubs
{
    /// <summary>
    /// Sends live auction updates. It is only for watching: starting an auction
    /// and placing a boli go through AuctionController.
    ///
    /// The browser joins a group first and then loads the state from the API.
    /// In that order it cannot miss a change in between. It must do both again
    /// after a reconnect.
    /// </summary>
    [Authorize(Roles = "Admin,Users")]
    public class AuctionHub : Hub<IAuctionClient>
    {
        public const string Path = "/api/hubs/auction";

        private readonly IMediator _mediator;

        public AuctionHub(IMediator mediator)
        {
            _mediator = mediator;
        }

        public static string GetRoom(Guid groupId)
        {
            return $"auction-{groupId}";
        }

        public async Task JoinAuction(Guid groupId)
        {
            var user = Context.User;

            if (!Guid.TryParse(
                user?.FindFirstValue(ClaimTypes.NameIdentifier),
                out var userId))
            {
                throw new HubException("Please sign in again.");
            }

            // Only the Admin and the members of this group may watch

            var result = await _mediator.Send(
                new GetAuctionStateQuery(
                    groupId,
                    userId,
                    user!.IsInRole("Admin")),
                Context.ConnectionAborted);

            if (!result.IsSuccess)
            {
                throw new HubException(result.Error);
            }

            await Groups.AddToGroupAsync(
                Context.ConnectionId,
                GetRoom(groupId),
                Context.ConnectionAborted);
        }

        public async Task LeaveAuction(Guid groupId)
        {
            await Groups.RemoveFromGroupAsync(
                Context.ConnectionId,
                GetRoom(groupId),
                Context.ConnectionAborted);
        }
    }
}
