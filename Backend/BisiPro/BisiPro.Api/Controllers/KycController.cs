using BisiPro.Application.Features.Kyc;
using BisiPro.Application.Features.Kyc.Commands.ApproveKyc;
using BisiPro.Application.Features.Kyc.Commands.RejectKyc;
using BisiPro.Application.Features.Kyc.Commands.UploadKyc;
using BisiPro.Application.Features.Kyc.Queries.GetAllKyc;
using BisiPro.Application.Features.Kyc.Queries.GetKycImage;
using BisiPro.Application.Features.Kyc.Queries.GetMyKyc;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Kyc;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BisiPro.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class KycController : ControllerBase
    {
        private readonly IMediator _mediator;
        private readonly ILogger<KycController> _logger;

        public KycController(
            IMediator mediator,
            ILogger<KycController> logger)
        {
            _mediator = mediator;
            _logger = logger;
        }

        // 1. Upload My KYC Image

        [Authorize(Roles = "Users")]
        [HttpPost]
        public async Task<IActionResult> Upload(
            IFormFile? file,
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId))
            {
                return Unauthorized();
            }

            // Checked before reading, so a large file is never loaded in memory
            if (file?.Length > KycImageRules.MaxSizeInBytes)
            {
                return BadRequest(new ApiResponse<bool>
                {
                    IsSuccess = false,
                    Error = KycImageRules.TooLargeMessage
                });
            }

            using var content = new MemoryStream();

            if (file != null)
            {
                await file.CopyToAsync(content, cancellationToken);
            }

            var result = await _mediator.Send(
                new UploadKycCommand(userId, content.ToArray()),
                cancellationToken);

            if (!result.IsSuccess)
            {
                return BadRequest(result);
            }

            _logger.LogInformation(
                "User {UserId} submitted a KYC image",
                userId);

            return Ok(result);
        }

        // 2. Get My KYC Status

        [Authorize(Roles = "Users")]
        [HttpGet("me")]
        public async Task<IActionResult> GetMyKyc(
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId))
            {
                return Unauthorized();
            }

            var result = await _mediator.Send(
                new GetMyKycQuery(userId),
                cancellationToken);

            return result.IsSuccess ? Ok(result) : NotFound(result);
        }

        // 3. Get All Submitted KYC (Admin)

        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] KycFilter filter,
            CancellationToken cancellationToken)
        {
            var result = await _mediator.Send(
                new GetAllKycQuery(filter),
                cancellationToken);

            return Ok(result);
        }

        // 4. View KYC Image (Admin or the owner)

        [HttpGet("{id:guid}/image")]
        public async Task<IActionResult> GetImage(
            Guid id,
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var userId))
            {
                return Unauthorized();
            }

            var result = await _mediator.Send(
                new GetKycImageQuery(id, userId, User.IsInRole("Admin")),
                cancellationToken);

            if (!result.IsSuccess || result.Data == null)
            {
                return NotFound(result);
            }

            // An identity document must not stay in the browser or a proxy cache
            Response.Headers.CacheControl = "no-store";
            Response.Headers.XContentTypeOptions = "nosniff";

            return File(result.Data.Content, result.Data.ContentType);
        }

        // 5. Approve KYC (Admin)

        [Authorize(Roles = "Admin")]
        [HttpPost("{id:guid}/approve")]
        public async Task<IActionResult> Approve(
            Guid id,
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var adminId))
            {
                return Unauthorized();
            }

            var result = await _mediator.Send(
                new ApproveKycCommand(id, adminId),
                cancellationToken);

            if (!result.IsSuccess)
            {
                return BadRequest(result);
            }

            _logger.LogInformation(
                "Admin {AdminId} approved KYC document {DocumentId}",
                adminId,
                id);

            return Ok(result);
        }

        // 6. Reject KYC (Admin)

        [Authorize(Roles = "Admin")]
        [HttpPost("{id:guid}/reject")]
        public async Task<IActionResult> Reject(
            Guid id,
            [FromBody] RejectKycRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetUserId(out var adminId))
            {
                return Unauthorized();
            }

            var result = await _mediator.Send(
                new RejectKycCommand(id, adminId, request.RejectionReason),
                cancellationToken);

            if (!result.IsSuccess)
            {
                return BadRequest(result);
            }

            _logger.LogInformation(
                "Admin {AdminId} rejected KYC document {DocumentId}",
                adminId,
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
