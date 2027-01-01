using BisiPro.Application.Features.Auctions.Commands.ControlAuction;
using BisiPro.Application.Features.Auctions.Commands.PlaceBoli;
using BisiPro.Application.Features.Auctions.Commands.StartAuction;
using BisiPro.Application.Features.Auctions.Queries.GetAuctionGroups;
using BisiPro.Application.Features.Auctions.Queries.GetAuctionState;
using BisiPro.Contracts.DTO_s.Auctions;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BisiPro.Api.Controllers
{
    /// <summary>
    /// Live auctions of the groups of type Auction. Every change is also sent to
    /// the people watching through <see cref="Hubs.AuctionHub"/>.
    /// </summary>
    [Authorize(Roles = "Admin,Users")]
    [ApiController]
    [Route("api/[controller]")]
    public class AuctionController : ControllerBase
    {
        private readonly IMediator _mediator;
        private readonly ILogger<AuctionController> _logger;

        public AuctionController(
            IMediator mediator,
            ILogger<AuctionController> logger)
        {
            _mediator = mediator;
            _logger = logger;
        }

        // 1. Get Auction Groups (all for Admin, own groups for a user)

        [HttpGet]
        public async Task<IActionResult> GetAuctionGroups(
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId))
            {
                return Unauthorized();
            }

            var result = await _mediator.Send(
                new GetAuctionGroupsQuery(userId, User.IsInRole("Admin")),
                cancellationToken);

            return Ok(result);
        }

        // 2. Get The Auction Of A Group (Admin or a member of the group)

        [HttpGet("group/{groupId:guid}")]
        public async Task<IActionResult> GetState(
            Guid groupId,
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId))
            {
                return Unauthorized();
            }

            var result = await _mediator.Send(
                new GetAuctionStateQuery(
                    groupId,
                    userId,
                    User.IsInRole("Admin")),
                cancellationToken);

            return result.IsSuccess ? Ok(result) : NotFound(result);
        }

        // 3. Start The Auction Of A Group, On Its Auction Day (Admin)

        [Authorize(Roles = "Admin")]
        [HttpPost("group/{groupId:guid}/start")]
        public async Task<IActionResult> Start(
            Guid groupId,
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var adminId))
            {
                return Unauthorized();
            }

            var result = await _mediator.Send(
                new StartAuctionCommand(groupId, adminId),
                cancellationToken);

            if (!result.IsSuccess)
            {
                return BadRequest(result);
            }

            _logger.LogInformation(
                "Admin {AdminId} started the auction of group {GroupId}",
                adminId,
                groupId);

            return Ok(result);
        }

        // 4. Pause, Resume Or Cancel (Admin)

        [Authorize(Roles = "Admin")]
        [HttpPost("{id:guid}/pause")]
        public Task<IActionResult> Pause(
            Guid id,
            CancellationToken cancellationToken)
        {
            return ControlAsync(id, AuctionControl.Pause, cancellationToken);
        }

        [Authorize(Roles = "Admin")]
        [HttpPost("{id:guid}/resume")]
        public Task<IActionResult> Resume(
            Guid id,
            CancellationToken cancellationToken)
        {
            return ControlAsync(id, AuctionControl.Resume, cancellationToken);
        }

        [Authorize(Roles = "Admin")]
        [HttpPost("{id:guid}/cancel")]
        public Task<IActionResult> Cancel(
            Guid id,
            CancellationToken cancellationToken)
        {
            return ControlAsync(id, AuctionControl.Cancel, cancellationToken);
        }

        // 5. Place A Boli (a member for themselves, the Admin for a member)

        [HttpPost("{id:guid}/bolis")]
        public async Task<IActionResult> PlaceBoli(
            Guid id,
            [FromBody] PlaceBoliRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId))
            {
                return Unauthorized();
            }

            var result = await _mediator.Send(
                new PlaceBoliCommand(
                    id,
                    userId,
                    User.IsInRole("Admin"),
                    request),
                cancellationToken);

            return result.IsSuccess ? Ok(result) : BadRequest(result);
        }

        private async Task<IActionResult> ControlAsync(
            Guid id,
            AuctionControl control,
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var adminId))
            {
                return Unauthorized();
            }

            var result = await _mediator.Send(
                new ControlAuctionCommand(id, adminId, control),
                cancellationToken);

            if (!result.IsSuccess)
            {
                return BadRequest(result);
            }

            _logger.LogInformation(
                "Admin {AdminId} used {Control} on auction {AuctionId}",
                adminId,
                control,
                id);

            return Ok(result);
        }

        private bool TryGetUserId(out Guid userId)
        {
            return Guid.TryParse(
                User.FindFirstValue(ClaimTypes.NameIdentifier),
                out userId);
        }
    }
}
