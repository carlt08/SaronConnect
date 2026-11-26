using FluentValidation;
using Microsoft.Extensions.Options;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Cases;
using SaronConnect.Domain.Enums;

namespace SaronConnect.Application.Validators;

// Limits match the Angular report form (src/app/features/reporting/councillor-form.page.ts).

public sealed class CreateCaseRequestValidator : AbstractValidator<CreateCaseRequest>
{
    public CreateCaseRequestValidator(IOptions<FileUploadOptions> uploads)
    {
        RuleFor(x => x.Category).NotNull().IsInEnum();
        RuleFor(x => x.Title).Text(5, 100);
        RuleFor(x => x.Description).Text(15, 1000);
        RuleFor(x => x.Location).Text(5, 200);
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90);
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180);
        RuleFor(x => x.ConsentGiven).Equal(true).WithMessage("Consent to the privacy notice is required.");

        RuleFor(x => x.Resident).NotNull().SetValidator(new ResidentContactValidator());

        RuleFor(x => x.Attachments).NotNull().Must(a => a.Count <= uploads.Value.MaxFilesPerCase)
            .WithMessage($"You can attach up to {uploads.Value.MaxFilesPerCase} photos.");
        RuleForEach(x => x.Attachments).ChildRules(a =>
        {
            a.RuleFor(x => x.FileName).NotEmpty().MaximumLength(255);
            a.RuleFor(x => x.Content).NotEmpty();
        });
    }
}

public sealed class ResidentContactValidator : AbstractValidator<ResidentContactDto>
{
    public ResidentContactValidator()
    {
        RuleFor(x => x.FullName).Text(2, 80);
        RuleFor(x => x.Phone).NotEmpty().Matches(ValidationRules.PhonePattern)
            .WithMessage("Enter a South African phone number, for example 071 234 5678.");
        RuleFor(x => x.PreferredContact).NotNull().IsInEnum();
        RuleFor(x => x.Email).EmailAddress().MaximumLength(120);
        RuleFor(x => x.Email).NotEmpty()
            .When(x => x.PreferredContact == ContactMethod.Email)
            .WithMessage("An email address is required when email is the preferred contact method.");
    }
}

public sealed class UpdateCaseRequestValidator : AbstractValidator<UpdateCaseRequest>
{
    public UpdateCaseRequestValidator()
    {
        RuleFor(x => x.Category).NotNull().IsInEnum();
        RuleFor(x => x.Priority).NotNull().IsInEnum();
        RuleFor(x => x.Title).Text(5, 100);
        RuleFor(x => x.Description).Text(15, 1000);
        RuleFor(x => x.Location).Text(5, 200);
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90);
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180);
        RuleFor(x => x.AssignedToUserId).MaximumLength(450);
    }
}

public sealed class ChangeCaseStatusRequestValidator : AbstractValidator<ChangeCaseStatusRequest>
{
    public ChangeCaseStatusRequestValidator()
    {
        RuleFor(x => x.Status).NotNull().IsInEnum();
        RuleFor(x => x.Message).MaximumLength(500);
    }
}

public sealed class CaseUpdateRequestValidator : AbstractValidator<CaseUpdateRequest>
{
    public CaseUpdateRequestValidator() => RuleFor(x => x.Message).Text(5, 500);
}

public sealed class CaseNoteRequestValidator : AbstractValidator<CaseNoteRequest>
{
    public CaseNoteRequestValidator() => RuleFor(x => x.Note).Text(1, 1000);
}

public sealed class MunicipalReferenceRequestValidator : AbstractValidator<MunicipalReferenceRequest>
{
    public MunicipalReferenceRequestValidator()
    {
        RuleFor(x => x.MunicipalReference).Text(2, 40);
        RuleFor(x => x.Feedback).MaximumLength(1000);
    }
}

public sealed class TrackCaseRequestValidator : AbstractValidator<TrackCaseRequest>
{
    public TrackCaseRequestValidator() => RuleFor(x => x.Phone).NotEmpty().MaximumLength(30);
}
