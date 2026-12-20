using BisiPro.Application.Features.Users.Queries.GetUserById;
using BisiPro.Application.Features.Users.Queries.UserQuries;
using BisiPro.Contracts.DTO_s.Users;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BisiPro.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class UserController : ControllerBase
    {
        private readonly IMediator _mediator;
        private readonly ILogger<UserController> _logger;

        public UserController(
           IMediator mediator,
           ILogger<UserController> logger)
        {
            _mediator = mediator;
            _logger = logger;
        }

        [Authorize(Roles = "Admin,Agent")]
        [HttpGet("all")]
        public async Task<IActionResult> GetAllUsers(
        [FromQuery] UserFilterRequest filter,
        CancellationToken cancellationToken)
        { 
            // Allow only Users and Agent roles as filters
            if (filter.Role != "Users" && filter.Role != "Agent")
            {
                return BadRequest("Invalid role filter.");
            }

            // Only Admin can retrieve all Agents
            if (filter.Role == "Agent" && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            Guid? agentId = null;
            // Restrict non-Admin callers to their assigned groups
            if (!User.IsInRole("Admin"))
            {
                var userIdClaim = User.FindFirst(
                    ClaimTypes.NameIdentifier);

                if (userIdClaim == null ||
                    !Guid.TryParse(userIdClaim.Value, out var userId))
                {
                    return Unauthorized();
                }

                agentId = userId;
            }

            _logger.LogInformation(
            "Get users request. Role: {Role}, AgentId: {AgentId}",
             filter.Role,
            agentId);

            var query = new GetAllUsersQuery(filter, agentId);

            var result = await _mediator.Send(
                query,
                cancellationToken);

            if (!result.IsSuccess)
            {
                _logger.LogWarning(
                    "Failed to retrieve users.");

                return BadRequest(result);
            }

            _logger.LogInformation(
                "Users retrieved successfully. TotalCount: {TotalCount}",
                result.Data?.TotalCount);

            return Ok(result);
        }

        [HttpGet("{id:guid}")]
        public async  Task<IActionResult> GetUserById(Guid id, CancellationToken cancellationToken)
        {
            _logger.LogInformation(
               "Get User request received for UserId: {UserId}",
               id);

            var result = await _mediator.Send(new GetUserByIdQuery(id), cancellationToken);

            if (!result.IsSuccess)
            {
                _logger.LogWarning(
                   "User not found for UserId: {UserId}",
                   id);

                return NotFound(result);
            }

            _logger.LogInformation(
               "User retrieved successfully for UserId: {UserId}",
               id);

            return Ok(result);
        }


        [HttpGet("me")]
        public async Task<IActionResult> GetMyProfile(
        CancellationToken cancellationToken)
        {
            var userIdClaim = User.FindFirst(
                System.Security.Claims.ClaimTypes.NameIdentifier);

            if (userIdClaim == null)
            {
                return Unauthorized();
            }

            if (!Guid.TryParse(userIdClaim.Value, out var userId))
            {
                return Unauthorized();
            }

            _logger.LogInformation(
                "Get current user profile request received for UserId: {UserId}",
                userId);

            var result = await _mediator.Send(
                new GetUserByIdQuery(userId),
                cancellationToken);

            if (!result.IsSuccess)
            {
                return NotFound(result);
            }

            return Ok(result);
        }
    }
}
