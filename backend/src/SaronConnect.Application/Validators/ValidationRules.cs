using FluentValidation;

namespace SaronConnect.Application.Validators;

internal static class ValidationRules
{
    public const string PhonePattern = @"^(\+27|0)[0-9 ()-]{8,14}$";

    /// <summary>An app asset path (assets/...) or an absolute https:// URL. Blocks javascript:, data: and path traversal.</summary>
    public static bool IsSafeImageUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return true;
        var value = url.Trim();
        if (value.Contains("..")) return false;
        if (value.StartsWith("assets/", StringComparison.Ordinal) || value.StartsWith("/assets/", StringComparison.Ordinal)) return true;
        return Uri.TryCreate(value, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps;
    }

    public static bool IsHttpsUrl(string? url) =>
        Uri.TryCreate(url?.Trim(), UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps;

    public static IRuleBuilderOptions<T, string?> SafeImageUrl<T>(this IRuleBuilder<T, string?> rule) =>
        rule.MaximumLength(500).Must(IsSafeImageUrl).WithMessage("Use an image from the app (assets/...) or an https:// address.");

    public static IRuleBuilderOptions<T, string> Text<T>(this IRuleBuilderInitial<T, string> rule, int min, int max) =>
        rule.Cascade(CascadeMode.Stop)
            .Must(v => !string.IsNullOrWhiteSpace(v)).WithMessage("'{PropertyName}' is required.")
            .Must(v => v.Trim().Length >= min).WithMessage($"'{{PropertyName}}' must be at least {min} characters.")
            .Must(v => v.Trim().Length <= max).WithMessage($"'{{PropertyName}}' must be {max} characters or fewer.");
}
