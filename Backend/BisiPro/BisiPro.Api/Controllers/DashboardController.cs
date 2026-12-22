using BisiPro.Application.Features.Dashboard.Queries;
using BisiPro.Application.Features.Dashboard.Queries.GetAgentDashboard;
using BisiPro.Application.Features.Dashboard.Queries.GetUserDashboard;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BisiPro.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class DashboardController : ControllerBase
    {
        private readonly IMediator _mediator;
        private readonly ILogger<DashboardController> _logger;

        public DashboardController(IMediator mediator, ILogger<DashboardController> logger)
        {
            _mediator = mediator;
            _logger = logger;
        }

        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<IActionResult> GetAdminDashboard(CancellationToken cancellationToken)
        {
            _logger.LogInformation(
               "Admin dashboard request received.");

            var query = new GetAdminDashboardQuery();

            var result = await _mediator.Send(
               query,
               cancellationToken);

            return Ok(result);
        }


        [Authorize(Roles = "Agent")]
        [HttpGet("agent")]
        public async Task<IActionResult> GetAgentDashboard(
            CancellationToken cancellationToken)
        {
            // Get Agent ID from JWT Token
            var agentIdClaim = User.FindFirst(
                ClaimTypes.NameIdentifier);

            if (agentIdClaim == null ||
                !Guid.TryParse(
                    agentIdClaim.Value,
                    out var agentId) ||
                agentId == Guid.Empty)
            {
                _logger.LogWarning(
                    "Invalid Agent ID in JWT token.");

                return Unauthorized();
            }

            _logger.LogInformation(
                "Agent dashboard request received for AgentId: {AgentId}",
                agentId);

            var query = new GetAgentDashboardQuery(agentId);

            var result = await _mediator.Send(
                query,
                cancellationToken);

            if (!result.IsSuccess)
            {
                _logger.LogWarning(
                    "Failed to retrieve dashboard for AgentId: {AgentId}",
                    agentId);

                return BadRequest(result);
            }

            _logger.LogInformation(
                "Agent dashboard retrieved successfully for AgentId: {AgentId}",
                agentId);

            return Ok(result);
        }


        [Authorize(Roles = "Users")]
        [HttpGet("user")]
        public async Task<IActionResult> GetUserDashboard(
        CancellationToken cancellationToken)
        {
            // Get User ID from JWT Token
            var userIdClaim = User.FindFirst(
                ClaimTypes.NameIdentifier);

            if (userIdClaim == null ||
                !Guid.TryParse(
                    userIdClaim.Value,
                    out var userId) ||
                userId == Guid.Empty)
            {
                _logger.LogWarning(
                    "Invalid User ID in JWT token.");

                return Unauthorized();
            }

            _logger.LogInformation(
                "User dashboard request received for UserId: {UserId}",
                userId);

            var query = new GetUserDashboardQuery(userId);

            var result = await _mediator.Send(
                query,
                cancellationToken);

            if (!result.IsSuccess)
            {
                _logger.LogWarning(
                    "Failed to retrieve dashboard for UserId: {UserId}",
                    userId);

                return BadRequest(result);
            }

            _logger.LogInformation(
                "User dashboard retrieved successfully for UserId: {UserId}",
                userId);

            return Ok(result);
        }
    }
}
