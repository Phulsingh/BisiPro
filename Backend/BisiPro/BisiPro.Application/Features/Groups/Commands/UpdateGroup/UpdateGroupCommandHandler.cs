using BisiPro.Application.Features.Groups.Commands.UpdateGroup;
using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Contracts.Common;
using BisiPro.Contracts.DTO_s.Groups;
using MediatR;

public class UpdateGroupCommandHandler
    : IRequestHandler<
        UpdateGroupCommand,
        ApiResponse<CreateGroupResponse>>
{
    private readonly IGroupRepository _groupRepository;
    private readonly IGroupMemberRepository _groupMemberRepository;

    public UpdateGroupCommandHandler(
        IGroupRepository groupRepository,
        IGroupMemberRepository groupMemberRepository)
    {
        _groupRepository = groupRepository;
        _groupMemberRepository = groupMemberRepository;
    }

    public async Task<ApiResponse<CreateGroupResponse>> Handle(
        UpdateGroupCommand command,
        CancellationToken cancellationToken)
    {
        var group = await _groupRepository.GetDetailsByIdAsync(
            command.GroupId,
            cancellationToken);

        if (group == null)
        {
            return new ApiResponse<CreateGroupResponse>
            {
                IsSuccess = false,
                Error = "Group not found."
            };
        }

        // Update properties
        group.GroupName = command.Request.GroupName;
        group.Description = command.Request.Description;
        group.BisiType = command.Request.BisiType;
        group.MonthlyAmount = command.Request.MonthlyAmount;
        group.TotalMembers = command.Request.TotalMembers;
        group.DurationInMonths = command.Request.DurationInMonths;
        group.StartDate = command.Request.StartDate;
        group.EndDate = command.Request.EndDate;
        group.CollectionDay = command.Request.CollectionDay;
        group.AuctionDay = command.Request.AuctionDay;
        group.ChittiTime = command.Request.ChittiTime;
        group.LateFee = command.Request.LateFee;
        group.GracePeriod = command.Request.GracePeriod;

        // Every member pays the full monthly amount of the group, so the
        // members follow the new amount. It is saved together with the group.
        var members = await _groupMemberRepository.GetActiveByGroupAsync(
            group.Id,
            cancellationToken);

        foreach (var member in members)
        {
            member.PayableAmount = group.MonthlyAmount;
        }

        await _groupRepository.UpdateAsync(
            group,
            cancellationToken);

        await _groupRepository.SaveChangesAsync(
            cancellationToken);

        return new ApiResponse<CreateGroupResponse>
        {
            IsSuccess = true,
            Data = new CreateGroupResponse
            {
                GroupId = group.Id,
                GroupName = group.GroupName,
                Message = "Group updated successfully."
            }
        };
    }
}
