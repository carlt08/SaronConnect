using System.Text.Json;

namespace SaronConnect.Application.Common;

public static class EnumNames
{
    /// <summary>The value used in JSON, e.g. CaseStatus.InProgress -> "in-progress".</summary>
    public static string ToKebab(Enum value) => JsonNamingPolicy.KebabCaseLower.ConvertName(value.ToString());
}
