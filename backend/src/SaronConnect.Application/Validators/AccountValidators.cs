using FluentValidation;
using SaronConnect.Application.Common;
using SaronConnect.Application.DTOs.Auth;
using SaronConnect.Application.DTOs.Settings;
using SaronConnect.Application.DTOs.Users;

namespace SaronConnect.Application.Validators;

// Password strength rules are enforced by ASP.NET Core Identity (see Infrastructure/DependencyInjection.cs).

public sealed class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    public LoginRequestValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Password).NotEmpty().MaximumLength(200);
    }
}

public sealed class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Password).NotEmpty().MinimumLength(10).MaximumLength(200);
        RuleFor(x => x.FullName).Text(2, 80);
        RuleFor(x => x.PhoneNumber).Matches(ValidationRules.PhonePattern).When(x => !string.IsNullOrEmpty(x.PhoneNumber));
    }
}

public sealed class ForgotPasswordRequestValidator : AbstractValidator<ForgotPasswordRequest>
{
    public ForgotPasswordRequestValidator() => RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
}

public sealed class ResetPasswordRequestValidator : AbstractValidator<ResetPasswordRequest>
{
    public ResetPasswordRequestValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Token).NotEmpty().MaximumLength(2000);
        RuleFor(x => x.NewPassword).NotEmpty().MinimumLength(10).MaximumLength(200);
    }
}

public sealed class CreateUserRequestValidator : AbstractValidator<CreateUserRequest>
{
    public CreateUserRequestValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.FullName).Text(2, 80);
        RuleFor(x => x.PhoneNumber).Matches(ValidationRules.PhonePattern).When(x => !string.IsNullOrEmpty(x.PhoneNumber));
        RuleFor(x => x.Ward).MaximumLength(80);
        RuleFor(x => x.Role).Must(Roles.IsValid).WithMessage($"Role must be one of: {string.Join(", ", Roles.All)}.");
        RuleFor(x => x.Password).NotEmpty().MinimumLength(10).MaximumLength(200);
    }
}

public sealed class UpdateUserRequestValidator : AbstractValidator<UpdateUserRequest>
{
    public UpdateUserRequestValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.FullName).Text(2, 80);
        RuleFor(x => x.PhoneNumber).Matches(ValidationRules.PhonePattern).When(x => !string.IsNullOrEmpty(x.PhoneNumber));
        RuleFor(x => x.Ward).MaximumLength(80);
    }
}

public sealed class UpdateUserStatusRequestValidator : AbstractValidator<UpdateUserStatusRequest>
{
    public UpdateUserStatusRequestValidator() => RuleFor(x => x.Status).NotNull().IsInEnum();
}

public sealed class UpdateUserRoleRequestValidator : AbstractValidator<UpdateUserRoleRequest>
{
    public UpdateUserRoleRequestValidator() =>
        RuleFor(x => x.Role).Must(Roles.IsValid).WithMessage($"Role must be one of: {string.Join(", ", Roles.All)}.");
}

public sealed class UpdateSettingsRequestValidator : AbstractValidator<UpdateSettingsRequest>
{
    public UpdateSettingsRequestValidator() =>
        RuleFor(x => x.MunicipalReportingUrl).NotEmpty().MaximumLength(500)
            .Must(ValidationRules.IsHttpsUrl).WithMessage("The municipal reporting URL must start with https://.");
}

public sealed class UpdateCouncillorProfileRequestValidator : AbstractValidator<UpdateCouncillorProfileRequest>
{
    public UpdateCouncillorProfileRequestValidator()
    {
        RuleFor(x => x.FullName).Text(1, 80);
        RuleFor(x => x.Title).Text(1, 100);
        RuleFor(x => x.Ward).Text(1, 80);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(120);
        RuleFor(x => x.Phone).Text(1, 40);
        RuleFor(x => x.OfficeAddress).MaximumLength(200);
        RuleFor(x => x.OfficeHours).MaximumLength(120);
        RuleFor(x => x.Notifications).NotNull();
    }
}
