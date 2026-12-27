using BisiPro.Application.Features.GroupJoinRequests.Queries.GetAllJoinRequests;
using BisiPro.Application.Features.GroupJoinRequests.Commands.ApproveJoinRequest;
using BisiPro.Application.Features.GroupJoinRequests.Commands.RejectJoinRequest;
using BisiPro.Contracts.DTO_s.GroupJoinRequests;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BisiPro.Api.Controllers
{
    [Authorize(Roles = "Admin")]
    [ApiController]
    [Route("api/[controller]")]
    public class JoinRequestsController : ControllerBase
    {
        private readonly IMediator _mediator;
        private readonly ILogger<JoinRequestsController> _logger;

        public JoinRequestsController(
            IMediator mediator,
            ILogger<JoinRequestsController> logger)
        {
            _mediator = mediator;
            _logger = logger;
        }

        // 1. Get All Join Requests

        [HttpGet]
        public async Task<IActionResult> GetAllJoinRequests(
            [FromQuery] GroupJoinRequestFilter filter,
            CancellationToken cancellationToken)
        {
            _logger.LogInformation(
                "Get all join requests received.");

            var query = new GetAllJoinRequestsQuery(filter);

            var result = await _mediator.Send(
                query,
                cancellationToken);

            if (!result.IsSuccess)
            {
                return BadRequest(result);
            }

            return Ok(result);
        }

        // 2. Approve Join Request

        [HttpPost("{requestId:guid}/approve")]
        public async Task<IActionResult> ApproveJoinRequest(
            Guid requestId,
            CancellationToken cancellationToken)
        {
            var adminIdClaim =
                User.FindFirst(ClaimTypes.NameIdentifier);

            if (adminIdClaim == null ||
                !Guid.TryParse(adminIdClaim.Value, out var adminId) ||
                adminId == Guid.Empty)
            {
                return Unauthorized();
            }

            _logger.LogInformation(
                "Admin {AdminId} approving join request {RequestId}",
                adminId,
                requestId);

            var command = new ApproveJoinRequestCommand(
                requestId,
                adminId);

            var result = await _mediator.Send(
                command,
                cancellationToken);

            if (!result.IsSuccess)
            {
                _logger.LogWarning(
                    "Failed to approve join request {RequestId}",
                    requestId);

                return BadRequest(result);
            }

            _logger.LogInformation(
                "Join request {RequestId} approved successfully",
                requestId);

            return Ok(result);
        }

        // 3. Reject Join Request

        [HttpPost("{requestId:guid}/reject")]
        public async Task<IActionResult> RejectJoinRequest(
            Guid requestId,
            [FromBody] RejectJoinRequestRequest request,
            CancellationToken cancellationToken)
        {
            var adminIdClaim =
                User.FindFirst(ClaimTypes.NameIdentifier);

            if (adminIdClaim == null ||
                !Guid.TryParse(adminIdClaim.Value, out var adminId) ||
                adminId == Guid.Empty)
            {
                return Unauthorized();
            }

            _logger.LogInformation(
                "Admin {AdminId} rejecting join request {RequestId}",
                adminId,
                requestId);

            var command = new RejectJoinRequestCommand(
                requestId,
                adminId,
                request.RejectionReason);

            var result = await _mediator.Send(
                command,
                cancellationToken);

            if (!result.IsSuccess)
            {
                _logger.LogWarning(
                    "Failed to reject join request {RequestId}",
                    requestId);

                return BadRequest(result);
            }

            _logger.LogInformation(
                "Join request {RequestId} rejected successfully",
                requestId);

            return Ok(result);
        }
    }
}