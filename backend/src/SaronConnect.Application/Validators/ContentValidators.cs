using FluentValidation;
using SaronConnect.Application.DTOs.Announcements;
using SaronConnect.Application.DTOs.Projects;

namespace SaronConnect.Application.Validators;

public sealed class ProjectRequestValidator : AbstractValidator<ProjectRequest>
{
    public ProjectRequestValidator()
    {
        RuleFor(x => x.Title).Text(5, 120);
        RuleFor(x => x.Description).Text(15, 800);
        RuleFor(x => x.Location).Text(1, 150);
        RuleFor(x => x.Category).NotNull().IsInEnum();
        RuleFor(x => x.Status).NotNull().IsInEnum();
        RuleFor(x => x.Progress).InclusiveBetween(0, 100);
        RuleFor(x => x.StartDate).NotNull();
        RuleFor(x => x.ExpectedCompletion).NotNull()
            .GreaterThanOrEqualTo(x => x.StartDate).When(x => x.StartDate is not null)
            .WithMessage("The expected completion date must be on or after the start date.");
        RuleFor(x => x.ImageUrl).SafeImageUrl();
    }
}

public sealed class MilestoneRequestValidator : AbstractValidator<MilestoneRequest>
{
    public MilestoneRequestValidator()
    {
        RuleFor(x => x.Title).Text(1, 120);
        RuleFor(x => x.Description).MaximumLength(500);
        RuleFor(x => x.TargetDate).NotNull();
    }
}

public sealed class UpdateMilestoneRequestValidator : AbstractValidator<UpdateMilestoneRequest>
{
    public UpdateMilestoneRequestValidator() => RuleFor(x => x.Status).NotNull().IsInEnum();
}

public sealed class ProjectUpdateRequestValidator : AbstractValidator<ProjectUpdateRequest>
{
    public ProjectUpdateRequestValidator() => RuleFor(x => x.Message).Text(5, 500);
}

public sealed class AnnouncementRequestValidator : AbstractValidator<AnnouncementRequest>
{
    public AnnouncementRequestValidator()
    {
        RuleFor(x => x.Title).Text(5, 120);
        RuleFor(x => x.Category).NotNull().IsInEnum();
        RuleFor(x => x.Priority).NotNull().IsInEnum();
        RuleFor(x => x.Summary).Text(10, 200);
        RuleFor(x => x.Body).Text(15, 3000);
        RuleFor(x => x.ImageUrl).SafeImageUrl();
    }
}
